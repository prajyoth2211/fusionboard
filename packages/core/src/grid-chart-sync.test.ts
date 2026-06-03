import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { GridChartSync } from './grid-chart-sync';
import { EventBus } from './event-bus';

describe('GridChartSync', () => {
  let eventBus: EventBus;
  let sync: GridChartSync;

  beforeEach(() => {
    vi.useFakeTimers();
    eventBus = new EventBus();
    sync = new GridChartSync({ eventBus, debounceMs: 100 });
  });

  afterEach(() => {
    sync.destroy();
    vi.useRealTimers();
  });

  it('should debounce grid selection emissions', () => {
    const handler = vi.fn();
    sync.onGridSelectionChange(handler);

    sync.emitGridSelection([1, 2, 3]);
    sync.emitGridSelection([4, 5, 6]);
    sync.emitGridSelection([7, 8, 9]);

    expect(handler).not.toHaveBeenCalled();

    vi.advanceTimersByTime(100);

    expect(handler).toHaveBeenCalledTimes(1);
    expect(handler).toHaveBeenCalledWith([7, 8, 9]);
  });

  it('should emit immediately when requested', () => {
    const handler = vi.fn();
    sync.onGridSelectionChange(handler);

    sync.emitGridSelectionImmediate([1, 2, 3]);

    expect(handler).toHaveBeenCalledTimes(1);
    expect(handler).toHaveBeenCalledWith([1, 2, 3]);
  });

  it('should support chart click events for bidirectional sync', () => {
    const handler = vi.fn();
    sync.onChartClick(handler);

    sync.emitChartClick({ dataIndex: 2, datasetIndex: 0, value: 42 });

    expect(handler).toHaveBeenCalledWith({ dataIndex: 2, datasetIndex: 0, value: 42 });
  });

  it('should support multiple listeners', () => {
    const h1 = vi.fn();
    const h2 = vi.fn();
    sync.onGridSelectionChange(h1);
    sync.onGridSelectionChange(h2);

    sync.emitGridSelectionImmediate([1]);

    expect(h1).toHaveBeenCalledTimes(1);
    expect(h2).toHaveBeenCalledTimes(1);
  });

  it('should unsubscribe individual listeners', () => {
    const h1 = vi.fn();
    const h2 = vi.fn();
    const unsub1 = sync.onGridSelectionChange(h1);
    sync.onGridSelectionChange(h2);

    unsub1();
    sync.emitGridSelectionImmediate([1]);

    expect(h1).not.toHaveBeenCalled();
    expect(h2).toHaveBeenCalledTimes(1);
  });

  it('should cancel pending debounce on flush', () => {
    const handler = vi.fn();
    sync.onGridSelectionChange(handler);

    sync.emitGridSelection([1, 2]);
    sync.flush();

    vi.advanceTimersByTime(200);
    expect(handler).not.toHaveBeenCalled();
  });

  it('should clean up on destroy', () => {
    const handler = vi.fn();
    sync.onGridSelectionChange(handler);
    sync.destroy();

    sync.emitGridSelectionImmediate([1]);
    expect(handler).not.toHaveBeenCalled();
  });
});
