/** Configuration for the FusionBoard theme system. */
export interface ThemeConfig {
  mode: 'light' | 'dark';
  colors: {
    primary: string;
    background: string;
    surface: string;
    text: string;
    border: string;
  };
  typography: {
    fontFamily: string;
  };
  spacing: {
    sm: number;
    md: number;
    lg: number;
  };
}

/** Serialized state of a single grid column. */
export interface GridColumnState {
  colId: string;
  width?: number;
  hide?: boolean;
  pinned?: 'left' | 'right' | null;
  sort?: 'asc' | 'desc' | null;
  sortIndex?: number;
}

/** Serialized grid state including columns, filters, sort, selection, pagination. */
export interface GridState {
  columnState: GridColumnState[];
  filterModel: Record<string, unknown>;
  sortModel: Array<{ colId: string; sort: 'asc' | 'desc' }>;
  selectedRowIds?: string[];
  paginationPage?: number;
  paginationPageSize?: number;
}

/** Serialized chart state. */
export interface ChartState {
  type: string;
  dataMapping?: Record<string, string>;
  options?: Record<string, unknown>;
}

/** Complete snapshot of a dashboard's state. */
export interface DashboardState {
  id: string;
  name: string;
  gridState?: GridState;
  chartState?: ChartState;
  theme?: ThemeConfig;
  metadata?: Record<string, unknown>;
  createdAt: string;
  updatedAt: string;
}

/** Current schema version for SavedView serialization. */
export const SAVED_VIEW_SCHEMA_VERSION = 2;

/** A named, persisted dashboard view that can be saved, restored, and shared. */
export interface SavedView {
  id: string;
  name: string;
  description?: string;
  dashboardState: DashboardState;
  tags?: string[];
  createdAt: string;
  updatedAt: string;
  /** Schema version — used for forward-compatible migrations. */
  schemaVersion?: number;
}

/** Async key-value storage backend. */
export interface StorageAdapter {
  get<T>(key: string): Promise<T | null>;
  set<T>(key: string, value: T): Promise<void>;
  remove(key: string): Promise<void>;
  keys(): Promise<string[]>;
  clear(): Promise<void>;
}

/**
 * Map of all known FusionBoard events and their payload types.
 * Extend this via declaration merging to add custom events.
 */
export interface FusionBoardEventMap {
  'view:saved': SavedView;
  'view:deleted': { id: string };
  'view:applied': SavedView;
  'view:imported': { count: number };
  'theme:changed': ThemeConfig;
  'grid:selectionChanged': unknown[];
  'chart:clicked': { dataIndex: number; datasetIndex: number; value: unknown };
}

/** Handler function for a typed event. */
export type EventHandler<T = unknown> = (payload: T) => void;

/** Middleware that intercepts ViewManager operations. */
export interface ViewManagerMiddleware {
  /** Called before a view is saved. Return a modified view or the same view. Throw to abort. */
  beforeSave?(view: SavedView): SavedView | Promise<SavedView>;
  /** Called after a view is saved. */
  afterSave?(view: SavedView): void | Promise<void>;
  /** Called before a view is applied. Return false to abort. */
  beforeApply?(view: SavedView): boolean | Promise<boolean>;
  /** Called after a view is applied. */
  afterApply?(view: SavedView): void | Promise<void>;
  /** Called before a view is deleted. Return false to abort. */
  beforeDelete?(id: string): boolean | Promise<boolean>;
  /** Called after a view is deleted. */
  afterDelete?(id: string): void | Promise<void>;
}

/** Migration function that transforms a view from one schema version to the next. */
export type ViewMigration = (view: SavedView) => SavedView;

/** Top-level configuration for FusionBoard. */
export interface FusionBoardConfig {
  storage?: StorageAdapter;
  theme?: ThemeConfig;
  namespace?: string;
  middleware?: ViewManagerMiddleware[];
}
