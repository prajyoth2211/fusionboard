import { describe, it, expect, beforeEach, vi } from 'vitest';
import { ViewManager } from './view-manager';
import { MemoryStorageAdapter } from './storage';
import { EventBus } from './event-bus';
import type { SavedView, DashboardState } from './types';

function createMockView(id: string, name: string): SavedView {
  const dashboardState: DashboardState = {
    id: `state_${id}`,
    name,
    createdAt: '2024-01-01T00:00:00.000Z',
    updatedAt: '2024-01-01T00:00:00.000Z',
  };
  return {
    id,
    name,
    dashboardState,
    createdAt: '2024-01-01T00:00:00.000Z',
    updatedAt: '2024-01-01T00:00:00.000Z',
  };
}

describe('ViewManager', () => {
  let storage: MemoryStorageAdapter;
  let eventBus: EventBus;
  let manager: ViewManager;

  beforeEach(() => {
    storage = new MemoryStorageAdapter();
    eventBus = new EventBus();
    manager = new ViewManager(storage, eventBus);
  });

  it('should save and retrieve a view', async () => {
    const view = createMockView('v1', 'Test View');
    await manager.saveView(view);

    const retrieved = await manager.getView('v1');
    expect(retrieved).not.toBeNull();
    expect(retrieved!.name).toBe('Test View');
  });

  it('should get all views', async () => {
    await manager.saveView(createMockView('v1', 'View 1'));
    await manager.saveView(createMockView('v2', 'View 2'));

    const views = await manager.getAllViews();
    expect(views).toHaveLength(2);
  });

  it('should update an existing view', async () => {
    const view = createMockView('v1', 'Original');
    await manager.saveView(view);

    const updated = { ...view, name: 'Updated' };
    await manager.saveView(updated);

    const views = await manager.getAllViews();
    expect(views).toHaveLength(1);
    expect(views[0].name).toBe('Updated');
  });

  it('should delete a view', async () => {
    await manager.saveView(createMockView('v1', 'View 1'));
    await manager.saveView(createMockView('v2', 'View 2'));

    await manager.deleteView('v1');

    const views = await manager.getAllViews();
    expect(views).toHaveLength(1);
    expect(views[0].id).toBe('v2');
  });

  it('should return null for non-existent view', async () => {
    const view = await manager.getView('non-existent');
    expect(view).toBeNull();
  });

  it('should apply a view and emit event', async () => {
    const view = createMockView('v1', 'Test View');
    await manager.saveView(view);

    const handler = vi.fn();
    eventBus.on('view:applied', handler);

    const applied = await manager.applyView('v1');
    expect(applied).not.toBeNull();
    expect(applied!.id).toBe('v1');
    expect(handler).toHaveBeenCalledTimes(1);
    expect(handler.mock.calls[0][0].id).toBe('v1');
  });

  it('should export views as JSON', async () => {
    await manager.saveView(createMockView('v1', 'View 1'));
    await manager.saveView(createMockView('v2', 'View 2'));

    const json = await manager.exportViewState();
    const parsed = JSON.parse(json);
    expect(parsed).toHaveLength(2);
  });

  it('should import views from JSON', async () => {
    const views = [createMockView('v1', 'Imported 1'), createMockView('v2', 'Imported 2')];
    const json = JSON.stringify(views);

    await manager.importViewState(json);

    const allViews = await manager.getAllViews();
    expect(allViews).toHaveLength(2);
    expect(allViews[0].name).toBe('Imported 1');
  });

  it('should throw on invalid import JSON', async () => {
    await expect(manager.importViewState('not json')).rejects.toThrow('malformed JSON');
  });

  it('should throw on non-array import', async () => {
    await expect(manager.importViewState('{"key": "value"}')).rejects.toThrow(
      'Invalid view state',
    );
  });

  it('should throw on entry missing id', async () => {
    const invalid = JSON.stringify([{ name: 'Test', dashboardState: {} }]);
    await expect(manager.importViewState(invalid)).rejects.toThrow('missing or empty "id"');
  });

  it('should throw on entry missing name', async () => {
    const invalid = JSON.stringify([{ id: 'v1', dashboardState: {} }]);
    await expect(manager.importViewState(invalid)).rejects.toThrow('missing or empty "name"');
  });

  it('should throw on entry missing dashboardState', async () => {
    const invalid = JSON.stringify([{ id: 'v1', name: 'Test' }]);
    await expect(manager.importViewState(invalid)).rejects.toThrow('missing "dashboardState"');
  });

  it('should emit events on save, delete, and import', async () => {
    const savedHandler = vi.fn();
    const deletedHandler = vi.fn();
    const importedHandler = vi.fn();

    eventBus.on('view:saved', savedHandler);
    eventBus.on('view:deleted', deletedHandler);
    eventBus.on('view:imported', importedHandler);

    await manager.saveView(createMockView('v1', 'Test'));
    expect(savedHandler).toHaveBeenCalledTimes(1);

    await manager.deleteView('v1');
    expect(deletedHandler).toHaveBeenCalledWith({ id: 'v1' });

    await manager.importViewState(JSON.stringify([createMockView('v2', 'Test')]));
    expect(importedHandler).toHaveBeenCalledWith({ count: 1 });
  });
});
