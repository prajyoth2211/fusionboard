import { Injectable, OnDestroy, InjectionToken, Inject, Optional } from '@angular/core';
import {
  ViewManager,
  EventBus,
  MemoryStorageAdapter,
  defaultLightTheme,
  type StorageAdapter,
  type ThemeConfig,
  type SavedView,
  type DashboardState,
  type ViewManagerMiddleware,
} from '@fusionboard/core';
import { BehaviorSubject, Observable } from 'rxjs';

/** Injection token for providing a custom StorageAdapter. */
export const FUSIONBOARD_STORAGE = new InjectionToken<StorageAdapter>(
  'FusionBoard Storage Adapter',
);

/** Injection token for providing initial theme config. */
export const FUSIONBOARD_THEME = new InjectionToken<ThemeConfig>('FusionBoard Theme Config');

/** Injection token for middleware array. */
export const FUSIONBOARD_MIDDLEWARE = new InjectionToken<ViewManagerMiddleware[]>(
  'FusionBoard Middleware',
);

/**
 * Angular service providing access to FusionBoard's core functionality.
 * Inject this service to manage views, themes, and grid-chart sync.
 *
 * @example
 * // In your module providers:
 * providers: [
 *   FusionBoardService,
 *   { provide: FUSIONBOARD_STORAGE, useValue: new LocalStorageAdapter('my-app') },
 * ]
 *
 * // In your component:
 * constructor(private fb: FusionBoardService) {
 *   this.fb.theme$.subscribe(theme => this.applyTheme(theme));
 * }
 */
@Injectable({ providedIn: 'root' })
export class FusionBoardService implements OnDestroy {
  private viewManager: ViewManager;
  private eventBus: EventBus;

  private themeSubject: BehaviorSubject<ThemeConfig>;
  private viewsSubject = new BehaviorSubject<SavedView[]>([]);
  private selectionSubject = new BehaviorSubject<unknown[]>([]);

  /** Observable of the current theme. Emits on every theme change. */
  readonly theme$: Observable<ThemeConfig>;
  /** Observable of all saved views. Emits when views are added/removed/imported. */
  readonly views$: Observable<SavedView[]>;
  /** Observable of the latest grid selection. Emits on every selection change. */
  readonly gridSelection$: Observable<unknown[]>;

  constructor(
    @Optional() @Inject(FUSIONBOARD_STORAGE) storage: StorageAdapter | null,
    @Optional() @Inject(FUSIONBOARD_THEME) initialTheme: ThemeConfig | null,
    @Optional() @Inject(FUSIONBOARD_MIDDLEWARE) middleware: ViewManagerMiddleware[] | null,
  ) {
    this.eventBus = new EventBus();
    const storageAdapter = storage ?? new MemoryStorageAdapter();
    this.viewManager = new ViewManager({
      storage: storageAdapter,
      eventBus: this.eventBus,
      middleware: middleware ?? [],
    });

    this.themeSubject = new BehaviorSubject<ThemeConfig>(initialTheme ?? defaultLightTheme);
    this.theme$ = this.themeSubject.asObservable();
    this.views$ = this.viewsSubject.asObservable();
    this.gridSelection$ = this.selectionSubject.asObservable();

    this.eventBus.on('view:saved', () => this.refreshViews());
    this.eventBus.on('view:deleted', () => this.refreshViews());
    this.eventBus.on('view:imported', () => this.refreshViews());
    this.eventBus.on('grid:selectionChanged', (rows) => {
      this.selectionSubject.next(rows as unknown[]);
    });

    this.refreshViews();
  }

  ngOnDestroy(): void {
    this.eventBus.removeAllListeners();
    this.themeSubject.complete();
    this.viewsSubject.complete();
    this.selectionSubject.complete();
  }

  /** Get the underlying EventBus for custom event handling. */
  getEventBus(): EventBus {
    return this.eventBus;
  }

  /** Get the ViewManager instance for advanced operations. */
  getViewManager(): ViewManager {
    return this.viewManager;
  }

  /** Get the current theme synchronously. */
  getTheme(): ThemeConfig {
    return this.themeSubject.value;
  }

  /** Set a new theme and notify all subscribers. */
  setTheme(theme: ThemeConfig): void {
    this.themeSubject.next(theme);
    this.eventBus.emit('theme:changed', theme);
  }

  /** Toggle between light and dark mode. */
  toggleTheme(): void {
    const current = this.getTheme();
    const isDark = current.mode === 'dark';
    this.setTheme({
      ...current,
      mode: isDark ? 'light' : 'dark',
      colors: isDark
        ? {
            primary: '#2563eb',
            background: '#ffffff',
            surface: '#f8fafc',
            text: '#111827',
            border: '#e5e7eb',
          }
        : {
            primary: '#3b82f6',
            background: '#0f172a',
            surface: '#1e293b',
            text: '#f1f5f9',
            border: '#334155',
          },
    });
  }

  /** Save a new view with the given name and dashboard state. */
  async saveView(name: string, dashboardState: DashboardState): Promise<void> {
    const view: SavedView = {
      id: `view_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
      name,
      dashboardState,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    await this.viewManager.saveView(view);
  }

  /** Get all saved views. */
  async getAllViews(): Promise<SavedView[]> {
    return this.viewManager.getAllViews();
  }

  /** Apply a view by ID. Returns the view if found, null otherwise. */
  async applyView(id: string): Promise<SavedView | null> {
    return this.viewManager.applyView(id);
  }

  /** Delete a view by ID. */
  async deleteView(id: string): Promise<void> {
    return this.viewManager.deleteView(id);
  }

  /** Export all views as a JSON string. */
  async exportViews(): Promise<string> {
    return this.viewManager.exportViewState();
  }

  /** Import views from a JSON string. */
  async importViews(json: string): Promise<void> {
    return this.viewManager.importViewState(json);
  }

  /** Emit a grid selection change event. */
  emitGridSelection<T>(rows: T[]): void {
    this.eventBus.emit('grid:selectionChanged', rows);
  }

  private async refreshViews(): Promise<void> {
    const views = await this.viewManager.getAllViews();
    this.viewsSubject.next(views);
  }
}
