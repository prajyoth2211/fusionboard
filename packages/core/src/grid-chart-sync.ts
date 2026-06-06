import { EventBus } from './event-bus';

export interface GridChartSyncOptions {
  /** Debounce delay in ms before emitting selection changes. Default: 150. */
  debounceMs?: number;
  /** Event bus instance to use. Creates a new one if not provided. */
  eventBus?: EventBus;
}

/**
 * Manages bidirectional grid-chart synchronization with debouncing
 * and support for multiple chart consumers.
 *
 * @example
 * const sync = new GridChartSync({ debounceMs: 200, eventBus });
 * sync.onGridSelectionChange((rows) => updateChart(rows));
 * sync.onChartClick((info) => highlightGridRow(info));
 * sync.emitGridSelection(selectedRows);
 */
export class GridChartSync {
  private eventBus: EventBus;
  private debounceMs: number;
  private debounceTimer: ReturnType<typeof setTimeout> | null = null;

  constructor(options: GridChartSyncOptions = {}) {
    this.eventBus = options.eventBus ?? new EventBus();
    this.debounceMs = options.debounceMs ?? 150;
  }

  /**
   * Emit a grid selection change (debounced).
   * Multiple rapid calls within debounceMs will only trigger the last one.
   */
  emitGridSelection<T>(rows: T[]): void {
    if (this.debounceTimer) {
      clearTimeout(this.debounceTimer);
    }
    this.debounceTimer = setTimeout(() => {
      this.eventBus.emit('grid:selectionChanged', rows);
      this.debounceTimer = null;
    }, this.debounceMs);
  }

  /** Emit immediately without debounce (for programmatic use). */
  emitGridSelectionImmediate<T>(rows: T[]): void {
    if (this.debounceTimer) {
      clearTimeout(this.debounceTimer);
      this.debounceTimer = null;
    }
    this.eventBus.emit('grid:selectionChanged', rows);
  }

  /** Emit a chart click event (for chart → grid sync). */
  emitChartClick(info: { dataIndex: number; datasetIndex: number; value: unknown }): void {
    this.eventBus.emit('chart:clicked', info);
  }

  /** Subscribe to grid selection changes. Multiple charts can listen independently. */
  onGridSelectionChange<T>(handler: (rows: T[]) => void): () => void {
    return this.eventBus.on('grid:selectionChanged', handler as (payload: unknown) => void);
  }

  /** Subscribe to chart click events (for bidirectional sync). */
  onChartClick(
    handler: (info: { dataIndex: number; datasetIndex: number; value: unknown }) => void,
  ): () => void {
    return this.eventBus.on('chart:clicked', handler);
  }

  /** Cancel any pending debounced emission. */
  flush(): void {
    if (this.debounceTimer) {
      clearTimeout(this.debounceTimer);
      this.debounceTimer = null;
    }
  }

  /** Clean up all listeners and timers. */
  destroy(): void {
    this.flush();
    this.eventBus.removeAllListeners('grid:selectionChanged');
    this.eventBus.removeAllListeners('chart:clicked');
  }
}
