import type { SavedView, StorageAdapter, ViewManagerMiddleware, ViewMigration } from './types';
import { SAVED_VIEW_SCHEMA_VERSION } from './types';
import { EventBus } from './event-bus';

const VIEWS_KEY = 'views';

export interface ViewManagerOptions {
  storage: StorageAdapter;
  eventBus?: EventBus;
  middleware?: ViewManagerMiddleware[];
  /** Custom migrations keyed by target version. Applied in order. */
  migrations?: Map<number, ViewMigration>;
}

/**
 * Manages saved dashboard views with persistence, middleware pipeline,
 * and schema migration support.
 *
 * @example
 * const manager = new ViewManager({
 *   storage: new LocalStorageAdapter(),
 *   middleware: [loggingMiddleware],
 * });
 * await manager.saveView(view);
 */
export class ViewManager {
  private storage: StorageAdapter;
  private eventBus: EventBus;
  private middleware: ViewManagerMiddleware[];
  private migrations: Map<number, ViewMigration>;
  // Serializes storage mutations to prevent read-modify-write races
  private queue: Promise<void> = Promise.resolve();

  constructor(storageOrOptions: StorageAdapter | ViewManagerOptions, eventBus?: EventBus) {
    if ('get' in storageOrOptions && typeof storageOrOptions.get === 'function') {
      this.storage = storageOrOptions as StorageAdapter;
      this.eventBus = eventBus ?? new EventBus();
      this.middleware = [];
      this.migrations = new Map();
    } else {
      const opts = storageOrOptions as ViewManagerOptions;
      this.storage = opts.storage;
      this.eventBus = opts.eventBus ?? new EventBus();
      this.middleware = opts.middleware ?? [];
      this.migrations = opts.migrations ?? new Map();
    }
  }

  private enqueue<T>(fn: () => Promise<T>): Promise<T> {
    const result = this.queue.then(fn);
    this.queue = result.then(
      () => {},
      () => {},
    );
    return result;
  }

  /** Add a middleware to the pipeline. */
  use(mw: ViewManagerMiddleware): void {
    this.middleware.push(mw);
  }

  /** Remove a middleware from the pipeline. */
  remove(mw: ViewManagerMiddleware): void {
    this.middleware = this.middleware.filter((m) => m !== mw);
  }

  /**
   * Save or update a view by ID. Runs beforeSave/afterSave middleware.
   * Stamps the current schema version automatically.
   * Serialized — concurrent saves won't race.
   */
  async saveView(view: SavedView): Promise<void> {
    return this.enqueue(async () => {
      let processedView: SavedView = { ...view, schemaVersion: SAVED_VIEW_SCHEMA_VERSION };

      for (const mw of this.middleware) {
        if (mw.beforeSave) {
          processedView = await mw.beforeSave(processedView);
        }
      }

      const views = await this.getAllViews();
      const existingIndex = views.findIndex((v) => v.id === processedView.id);

      if (existingIndex >= 0) {
        views[existingIndex] = { ...processedView, updatedAt: new Date().toISOString() };
      } else {
        views.push({
          ...processedView,
          createdAt: processedView.createdAt || new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        });
      }

      await this.storage.set(VIEWS_KEY, views);
      this.eventBus.emit('view:saved', processedView);

      for (const mw of this.middleware) {
        if (mw.afterSave) {
          await mw.afterSave(processedView);
        }
      }
    });
  }

  /**
   * Save or update a view by name (upsert). If a view with the same name exists,
   * it is updated in-place. Otherwise a new view is created.
   */
  async upsertViewByName(
    name: string,
    dashboardState: SavedView['dashboardState'],
  ): Promise<SavedView> {
    return this.enqueue(async () => {
      const views = await this.getAllViews();
      const existing = views.find((v) => v.name === name);
      const now = new Date().toISOString();

      const view: SavedView = existing
        ? { ...existing, dashboardState, updatedAt: now, schemaVersion: SAVED_VIEW_SCHEMA_VERSION }
        : {
            id: `view_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
            name,
            dashboardState,
            createdAt: now,
            updatedAt: now,
            schemaVersion: SAVED_VIEW_SCHEMA_VERSION,
          };

      if (existing) {
        const idx = views.indexOf(existing);
        views[idx] = view;
      } else {
        views.push(view);
      }

      await this.storage.set(VIEWS_KEY, views);
      this.eventBus.emit('view:saved', view);
      return view;
    });
  }

  /** Retrieve a single view by ID, applying migrations if needed. */
  async getView(id: string): Promise<SavedView | null> {
    const views = await this.getAllViews();
    const view = views.find((v) => v.id === id) ?? null;
    return view ? this.migrateView(view) : null;
  }

  /** Retrieve all views, applying migrations as needed. */
  async getAllViews(): Promise<SavedView[]> {
    const views = (await this.storage.get<SavedView[]>(VIEWS_KEY)) ?? [];
    return views.map((v) => this.migrateView(v));
  }

  /** Delete a view by ID. Runs beforeDelete/afterDelete middleware. Serialized. */
  async deleteView(id: string): Promise<void> {
    return this.enqueue(async () => {
      for (const mw of this.middleware) {
        if (mw.beforeDelete) {
          const proceed = await mw.beforeDelete(id);
          if (proceed === false) return;
        }
      }

      const views = await this.getAllViews();
      const filtered = views.filter((v) => v.id !== id);
      await this.storage.set(VIEWS_KEY, filtered);
      this.eventBus.emit('view:deleted', { id });

      for (const mw of this.middleware) {
        if (mw.afterDelete) {
          await mw.afterDelete(id);
        }
      }
    });
  }

  /** Apply a view by ID — emits 'view:applied'. Runs beforeApply/afterApply middleware. */
  async applyView(id: string): Promise<SavedView | null> {
    const view = await this.getView(id);
    if (!view) return null;

    for (const mw of this.middleware) {
      if (mw.beforeApply) {
        const proceed = await mw.beforeApply(view);
        if (proceed === false) return null;
      }
    }

    this.eventBus.emit('view:applied', view);

    for (const mw of this.middleware) {
      if (mw.afterApply) {
        await mw.afterApply(view);
      }
    }

    return view;
  }

  /** Serialize all views to a JSON string for export. */
  async exportViewState(): Promise<string> {
    const views = await this.getAllViews();
    return JSON.stringify(views, null, 2);
  }

  /** Import views from a JSON string. Validates entries and replaces all existing views. Serialized. */
  async importViewState(json: string): Promise<void> {
    let parsed: unknown;
    try {
      parsed = JSON.parse(json);
    } catch {
      throw new Error('Invalid view state: malformed JSON');
    }
    if (!Array.isArray(parsed)) {
      throw new Error('Invalid view state: expected an array of views');
    }
    const validated: SavedView[] = [];
    for (let i = 0; i < parsed.length; i++) {
      const entry = parsed[i];
      if (!entry || typeof entry !== 'object') {
        throw new Error(`Invalid view at index ${i}: not an object`);
      }
      const v = entry as Record<string, unknown>;
      if (typeof v.id !== 'string' || !v.id) {
        throw new Error(`Invalid view at index ${i}: missing or empty "id"`);
      }
      if (typeof v.name !== 'string' || !v.name) {
        throw new Error(`Invalid view at index ${i}: missing or empty "name"`);
      }
      if (!v.dashboardState || typeof v.dashboardState !== 'object') {
        throw new Error(`Invalid view at index ${i}: missing "dashboardState"`);
      }
      validated.push(this.migrateView(entry as SavedView));
    }
    await this.enqueue(async () => {
      await this.storage.set(VIEWS_KEY, validated);
      this.eventBus.emit('view:imported', { count: validated.length });
    });
  }

  /** Get the underlying EventBus instance. */
  getEventBus(): EventBus {
    return this.eventBus;
  }

  /** Apply schema migrations to bring a view up to the current version. */
  private migrateView(view: SavedView): SavedView {
    let current = view;
    const fromVersion = current.schemaVersion ?? 1;

    if (fromVersion >= SAVED_VIEW_SCHEMA_VERSION) return current;

    for (let v = fromVersion + 1; v <= SAVED_VIEW_SCHEMA_VERSION; v++) {
      const migration = this.migrations.get(v);
      if (migration) {
        current = migration(current);
      }
      current = { ...current, schemaVersion: v };
    }

    return current;
  }
}
