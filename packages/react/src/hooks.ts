import { useState, useEffect, useCallback, useRef } from 'react';
import type { SavedView, ThemeConfig } from '@fusionboard/core';
import { onSystemThemeChange } from '@fusionboard/core';
import { useFusionBoardContext } from './context';

/**
 * Primary hook for accessing FusionBoard context.
 * Provides the view manager, event bus, theme, and theme setter.
 */
export function useFusionBoard() {
  const ctx = useFusionBoardContext();
  return {
    viewManager: ctx.viewManager,
    eventBus: ctx.eventBus,
    theme: ctx.theme,
    setTheme: ctx.setTheme,
  };
}

/**
 * Hook for managing saved views — listing, saving, applying, deleting, and import/export.
 *
 * @example
 * const { views, saveView, applyView, deleteView } = useSavedViews();
 */
export function useSavedViews() {
  const { viewManager, eventBus } = useFusionBoardContext();
  const [views, setViews] = useState<SavedView[]>([]);
  const [activeViewId, setActiveViewId] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<Error | null>(null);

  const refreshViews = useCallback(async () => {
    const allViews = await viewManager.getAllViews();
    setViews(allViews);
  }, [viewManager]);

  useEffect(() => {
    refreshViews();

    const unsubSaved = eventBus.on('view:saved', refreshViews);
    const unsubDeleted = eventBus.on('view:deleted', refreshViews);
    const unsubImported = eventBus.on('view:imported', refreshViews);

    return () => {
      unsubSaved();
      unsubDeleted();
      unsubImported();
    };
  }, [eventBus, refreshViews]);

  const saveView = useCallback(
    async (view: SavedView) => {
      setIsLoading(true);
      setError(null);
      try {
        await viewManager.saveView(view);
      } catch (e) {
        setError(e instanceof Error ? e : new Error(String(e)));
        throw e;
      } finally {
        setIsLoading(false);
      }
    },
    [viewManager],
  );

  const deleteView = useCallback(
    async (id: string) => {
      setIsLoading(true);
      setError(null);
      try {
        await viewManager.deleteView(id);
        if (activeViewId === id) setActiveViewId(null);
      } catch (e) {
        setError(e instanceof Error ? e : new Error(String(e)));
        throw e;
      } finally {
        setIsLoading(false);
      }
    },
    [viewManager, activeViewId],
  );

  const applyView = useCallback(
    async (id: string) => {
      setIsLoading(true);
      setError(null);
      try {
        const view = await viewManager.applyView(id);
        if (view) setActiveViewId(id);
        return view;
      } catch (e) {
        setError(e instanceof Error ? e : new Error(String(e)));
        throw e;
      } finally {
        setIsLoading(false);
      }
    },
    [viewManager],
  );

  const exportViews = useCallback(() => viewManager.exportViewState(), [viewManager]);

  const importViews = useCallback(
    async (json: string) => {
      setIsLoading(true);
      setError(null);
      try {
        await viewManager.importViewState(json);
      } catch (e) {
        setError(e instanceof Error ? e : new Error(String(e)));
        throw e;
      } finally {
        setIsLoading(false);
      }
    },
    [viewManager],
  );

  /** Clear the current error state. */
  const clearError = useCallback(() => setError(null), []);

  return {
    views,
    activeViewId,
    isLoading,
    error,
    clearError,
    saveView,
    deleteView,
    applyView,
    exportViews,
    importViews,
    refreshViews,
  };
}

export interface GridChartSyncOptions {
  /** Debounce delay in ms. Default: 150. */
  debounceMs?: number;
  /** Whether to receive your own emissions. Default: false (prevents feedback loops). */
  selfNotify?: boolean;
}

/**
 * Hook for bidirectional grid-chart synchronization with debouncing.
 *
 * By default, the hook skips events it emitted itself to prevent feedback loops.
 * Set `selfNotify: true` if you need to handle your own emissions.
 *
 * @param onSelectionChange - Called when grid selection changes.
 * @param optionsOrDebounceMs - Options object or debounce delay in ms for backwards compat.
 *
 * @example
 * const { emitSelection } = useGridChartSync<SalesRow>((rows) => {
 *   setChartData(rows);
 * });
 * // In AG Grid onSelectionChanged:
 * emitSelection(gridApi.getSelectedRows());
 */
export function useGridChartSync<T = unknown>(
  onSelectionChange: (rows: T[]) => void,
  optionsOrDebounceMs: GridChartSyncOptions | number = {},
) {
  const opts =
    typeof optionsOrDebounceMs === 'number'
      ? { debounceMs: optionsOrDebounceMs }
      : optionsOrDebounceMs;
  const { debounceMs = 150, selfNotify = false } = opts;

  const { eventBus } = useFusionBoardContext();
  const callbackRef = useRef(onSelectionChange);
  callbackRef.current = onSelectionChange;
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const selfEmitRef = useRef(false);

  const emitSelection = useCallback(
    (rows: T[]) => {
      if (timerRef.current) clearTimeout(timerRef.current);
      timerRef.current = setTimeout(() => {
        selfEmitRef.current = true;
        eventBus.emit('grid:selectionChanged', rows);
        selfEmitRef.current = false;
        timerRef.current = null;
      }, debounceMs);
    },
    [eventBus, debounceMs],
  );

  const emitSelectionImmediate = useCallback(
    (rows: T[]) => {
      if (timerRef.current) {
        clearTimeout(timerRef.current);
        timerRef.current = null;
      }
      selfEmitRef.current = true;
      eventBus.emit('grid:selectionChanged', rows);
      selfEmitRef.current = false;
    },
    [eventBus],
  );

  useEffect(() => {
    const unsub = eventBus.on('grid:selectionChanged', (rows) => {
      if (!selfNotify && selfEmitRef.current) return;
      callbackRef.current((rows ?? []) as T[]);
    });
    return () => {
      unsub();
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, [eventBus, selfNotify]);

  return { emitSelection, emitSelectionImmediate };
}

/**
 * Hook for theme management with toggle support.
 *
 * @example
 * const { theme, toggleTheme, setTheme } = useTheme();
 */
export function useTheme() {
  const { theme, setTheme } = useFusionBoardContext();

  const toggleTheme = useCallback(() => {
    const newTheme: ThemeConfig = {
      ...theme,
      mode: theme.mode === 'light' ? 'dark' : 'light',
      colors:
        theme.mode === 'light'
          ? {
              primary: '#3b82f6',
              background: '#0f172a',
              surface: '#1e293b',
              text: '#f1f5f9',
              border: '#334155',
            }
          : {
              primary: '#2563eb',
              background: '#ffffff',
              surface: '#f8fafc',
              text: '#111827',
              border: '#e5e7eb',
            },
    };
    setTheme(newTheme);
  }, [theme, setTheme]);

  return { theme, setTheme, toggleTheme };
}

/**
 * Hook that subscribes to OS color scheme changes (prefers-color-scheme).
 * Calls the provided callback with 'light' or 'dark' on every change.
 *
 * @example
 * useSystemTheme((mode) => {
 *   setTheme(mode === 'dark' ? darkTheme : lightTheme);
 * });
 */
export function useSystemTheme(onModeChange: (mode: 'light' | 'dark') => void) {
  const callbackRef = useRef(onModeChange);
  callbackRef.current = onModeChange;

  useEffect(() => {
    return onSystemThemeChange((mode) => callbackRef.current(mode));
  }, []);
}
