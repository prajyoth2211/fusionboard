import { describe, it, expect, vi, beforeEach } from 'vitest';
import { ViewManager } from './view-manager';
import { MemoryStorageAdapter } from './storage';
import type { SavedView, DashboardState, ViewManagerMiddleware } from './types';

function createView(id: string, name: string): SavedView {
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

describe('ViewManager Middleware', () => {
  let storage: MemoryStorageAdapter;

  beforeEach(() => {
    storage = new MemoryStorageAdapter();
  });

  it('should run beforeSave middleware', async () => {
    const mw: ViewManagerMiddleware = {
      beforeSave: vi.fn((view) => ({ ...view, name: `[Modified] ${view.name}` })),
    };
    const manager = new ViewManager({ storage, middleware: [mw] });

    await manager.saveView(createView('v1', 'Test'));

    expect(mw.beforeSave).toHaveBeenCalledTimes(1);
    const saved = await manager.getView('v1');
    expect(saved!.name).toBe('[Modified] Test');
  });

  it('should run afterSave middleware', async () => {
    const afterSave = vi.fn();
    const manager = new ViewManager({ storage, middleware: [{ afterSave }] });

    await manager.saveView(createView('v1', 'Test'));

    expect(afterSave).toHaveBeenCalledTimes(1);
  });

  it('should abort apply when beforeApply returns false', async () => {
    const mw: ViewManagerMiddleware = {
      beforeApply: vi.fn(() => false),
    };
    const manager = new ViewManager({ storage, middleware: [mw] });

    await manager.saveView(createView('v1', 'Test'));
    const result = await manager.applyView('v1');

    expect(result).toBeNull();
    expect(mw.beforeApply).toHaveBeenCalledTimes(1);
  });

  it('should proceed with apply when beforeApply returns true', async () => {
    const afterApply = vi.fn();
    const mw: ViewManagerMiddleware = {
      beforeApply: vi.fn(() => true),
      afterApply,
    };
    const manager = new ViewManager({ storage, middleware: [mw] });

    await manager.saveView(createView('v1', 'Test'));
    const result = await manager.applyView('v1');

    expect(result).not.toBeNull();
    expect(afterApply).toHaveBeenCalledTimes(1);
  });

  it('should abort delete when beforeDelete returns false', async () => {
    const mw: ViewManagerMiddleware = {
      beforeDelete: vi.fn(() => false),
    };
    const manager = new ViewManager({ storage, middleware: [mw] });

    await manager.saveView(createView('v1', 'Test'));
    await manager.deleteView('v1');

    const views = await manager.getAllViews();
    expect(views).toHaveLength(1);
  });

  it('should chain multiple middleware in order', async () => {
    const order: string[] = [];
    const mw1: ViewManagerMiddleware = {
      beforeSave: (view) => {
        order.push('mw1');
        return view;
      },
    };
    const mw2: ViewManagerMiddleware = {
      beforeSave: (view) => {
        order.push('mw2');
        return view;
      },
    };
    const manager = new ViewManager({ storage, middleware: [mw1, mw2] });

    await manager.saveView(createView('v1', 'Test'));

    expect(order).toEqual(['mw1', 'mw2']);
  });

  it('should support adding middleware via use()', async () => {
    const manager = new ViewManager({ storage });
    const afterSave = vi.fn();
    manager.use({ afterSave });

    await manager.saveView(createView('v1', 'Test'));

    expect(afterSave).toHaveBeenCalledTimes(1);
  });

  it('should support removing middleware via remove()', async () => {
    const manager = new ViewManager({ storage });
    const mw: ViewManagerMiddleware = { afterSave: vi.fn() };
    manager.use(mw);
    manager.remove(mw);

    await manager.saveView(createView('v1', 'Test'));

    expect(mw.afterSave).not.toHaveBeenCalled();
  });
});

describe('ViewManager Concurrency', () => {
  it('should not lose views on concurrent saves', async () => {
    const storage = new MemoryStorageAdapter();
    const manager = new ViewManager({ storage });

    // Fire 10 concurrent saves
    await Promise.all(
      Array.from({ length: 10 }, (_, i) => manager.saveView(createView(`v${i}`, `View ${i}`))),
    );

    const views = await manager.getAllViews();
    expect(views).toHaveLength(10);
  });

  it('should upsert by name — create then update', async () => {
    const storage = new MemoryStorageAdapter();
    const manager = new ViewManager({ storage });

    const ds = createView('x', 'x').dashboardState;
    const first = await manager.upsertViewByName('MyView', ds);
    const second = await manager.upsertViewByName('MyView', { ...ds, name: 'updated' });

    expect(first.id).toBe(second.id);
    const views = await manager.getAllViews();
    expect(views).toHaveLength(1);
    expect(views[0].dashboardState.name).toBe('updated');
  });
});

describe('ViewManager Schema Migration', () => {
  it('should migrate views from older schema versions', async () => {
    const storage = new MemoryStorageAdapter();
    const migrations = new Map([[2, (view: SavedView) => ({ ...view, tags: ['migrated'] })]]);
    const manager = new ViewManager({ storage, migrations });

    // Store a v1 view directly
    await storage.set('views', [{ ...createView('v1', 'Old'), schemaVersion: 1 }]);

    const view = await manager.getView('v1');
    expect(view!.schemaVersion).toBe(2);
    expect(view!.tags).toEqual(['migrated']);
  });

  it('should not re-migrate views already at current version', async () => {
    const storage = new MemoryStorageAdapter();
    const migration = vi.fn((view: SavedView) => ({ ...view, tags: ['migrated'] }));
    const migrations = new Map([[2, migration]]);
    const manager = new ViewManager({ storage, migrations });

    await manager.saveView(createView('v1', 'Current'));
    await manager.getView('v1');

    expect(migration).not.toHaveBeenCalled();
  });
});
