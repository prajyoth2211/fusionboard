import { describe, it, expect, vi } from 'vitest';
import { EventBus } from './event-bus';

describe('EventBus', () => {
  it('should register and call event handlers', () => {
    const bus = new EventBus();
    const handler = vi.fn();
    bus.on('test', handler);

    bus.emit('test', { data: 'hello' });
    expect(handler).toHaveBeenCalledWith({ data: 'hello' });
  });

  it('should support multiple handlers for same event', () => {
    const bus = new EventBus();
    const h1 = vi.fn();
    const h2 = vi.fn();
    bus.on('test', h1);
    bus.on('test', h2);

    bus.emit('test', 'payload');
    expect(h1).toHaveBeenCalledWith('payload');
    expect(h2).toHaveBeenCalledWith('payload');
  });

  it('should unsubscribe via returned function', () => {
    const bus = new EventBus();
    const handler = vi.fn();
    const unsub = bus.on('test', handler);

    bus.emit('test');
    expect(handler).toHaveBeenCalledTimes(1);

    unsub();
    bus.emit('test');
    expect(handler).toHaveBeenCalledTimes(1);
  });

  it('should unsubscribe via off method', () => {
    const bus = new EventBus();
    const handler = vi.fn();
    bus.on('test', handler);

    bus.off('test', handler);
    bus.emit('test');
    expect(handler).not.toHaveBeenCalled();
  });

  it('should not call handlers for different events', () => {
    const bus = new EventBus();
    const handler = vi.fn();
    bus.on('event-a', handler);

    bus.emit('event-b');
    expect(handler).not.toHaveBeenCalled();
  });

  it('should remove all listeners for a specific event', () => {
    const bus = new EventBus();
    const h1 = vi.fn();
    const h2 = vi.fn();
    bus.on('test', h1);
    bus.on('test', h2);

    bus.removeAllListeners('test');
    bus.emit('test');
    expect(h1).not.toHaveBeenCalled();
    expect(h2).not.toHaveBeenCalled();
  });

  it('should remove all listeners when no event specified', () => {
    const bus = new EventBus();
    const h1 = vi.fn();
    const h2 = vi.fn();
    bus.on('event-a', h1);
    bus.on('event-b', h2);

    bus.removeAllListeners();
    bus.emit('event-a');
    bus.emit('event-b');
    expect(h1).not.toHaveBeenCalled();
    expect(h2).not.toHaveBeenCalled();
  });

  it('should handle emit with no listeners gracefully', () => {
    const bus = new EventBus();
    expect(() => bus.emit('no-listeners')).not.toThrow();
  });
});
