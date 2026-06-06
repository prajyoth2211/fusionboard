import type { GridState, ThemeConfig } from '@fusionboard/core';
import type { GridApi, ColumnState } from 'ag-grid-community';

/** Configuration for the AG Grid FusionBoard adapter. */
export interface AgGridFusionAdapterConfig {
  /** The AG Grid API instance from the `gridReady` event. */
  gridApi: GridApi;
  /** Whether to capture row selection state. Default: true. */
  trackSelection?: boolean;
  /** Whether to capture pagination state. Default: true. */
  trackPagination?: boolean;
}

/**
 * Capture the current AG Grid state as a serializable GridState object.
 *
 * Captures: column order, visibility, width, pinning, sort model, filter model,
 * selected row IDs, and pagination state.
 *
 * @param gridApi - The AG Grid API instance.
 * @returns A serializable GridState snapshot.
 *
 * @example
 * const state = captureAgGridState(gridApi);
 * localStorage.setItem('gridState', JSON.stringify(state));
 */
export function captureAgGridState(gridApi: GridApi): GridState {
  const rawColumnState: ColumnState[] = gridApi.getColumnState() ?? [];

  const columnState = rawColumnState.map((col) => ({
    colId: col.colId,
    width: col.width ?? undefined,
    hide: col.hide ?? undefined,
    pinned: (col.pinned as 'left' | 'right' | null) ?? null,
    sort: (col.sort as 'asc' | 'desc' | null) ?? null,
    sortIndex: col.sortIndex ?? undefined,
  }));

  const filterModel = gridApi.getFilterModel() ?? {};

  const sortModel = columnState
    .filter(
      (col): col is typeof col & { sort: 'asc' | 'desc' } =>
        col.sort !== null && col.sort !== undefined,
    )
    .sort((a, b) => (a.sortIndex ?? 0) - (b.sortIndex ?? 0))
    .map((col) => ({ colId: col.colId, sort: col.sort }));

  const selectedNodes = gridApi.getSelectedNodes?.() ?? [];
  const selectedRowIds = selectedNodes.map((node) => node.id ?? '').filter(Boolean);

  let paginationPage: number | undefined;
  let paginationPageSize: number | undefined;
  if (gridApi.paginationGetCurrentPage) {
    paginationPage = gridApi.paginationGetCurrentPage();
  }
  if (gridApi.paginationGetPageSize) {
    paginationPageSize = gridApi.paginationGetPageSize();
  }

  return {
    columnState,
    filterModel,
    sortModel,
    selectedRowIds: selectedRowIds.length > 0 ? selectedRowIds : undefined,
    paginationPage,
    paginationPageSize,
  };
}

/**
 * Apply a previously captured GridState to an AG Grid instance.
 *
 * @param gridApi - The AG Grid API instance.
 * @param state - The GridState to restore.
 *
 * @example
 * const state = JSON.parse(localStorage.getItem('gridState'));
 * applyAgGridState(gridApi, state);
 */
export function applyAgGridState(gridApi: GridApi, state: GridState): void {
  if (state.columnState) {
    gridApi.applyColumnState({ state: state.columnState, applyOrder: true });
  }

  if (state.filterModel) {
    gridApi.setFilterModel(state.filterModel);
  }

  if (state.selectedRowIds?.length) {
    const selectedSet = new Set(state.selectedRowIds);
    gridApi.forEachNode((node) => {
      node.setSelected(selectedSet.has(node.id ?? ''));
    });
  }

  if (state.paginationPage !== undefined && gridApi.paginationGoToPage) {
    gridApi.paginationGoToPage(state.paginationPage);
  }
}

/**
 * Create a convenience adapter wrapping an AG Grid API with capture/apply methods.
 *
 * @param config - Adapter configuration.
 * @returns An object with `capture()`, `apply()`, and `getSelectedRows()` methods.
 */
export function createAgGridFusionAdapter(config: AgGridFusionAdapterConfig) {
  const { gridApi, trackSelection = true, trackPagination = true } = config;

  return {
    capture(): GridState {
      const state = captureAgGridState(gridApi);
      if (!trackSelection) {
        delete state.selectedRowIds;
      }
      if (!trackPagination) {
        delete state.paginationPage;
        delete state.paginationPageSize;
      }
      return state;
    },

    apply(state: GridState): void {
      applyAgGridState(gridApi, state);
    },

    getSelectedRows<T = unknown>(): T[] {
      return gridApi.getSelectedRows() as T[];
    },
  };
}

/**
 * Map a FusionBoard ThemeConfig to AG Grid CSS custom properties.
 *
 * Apply the returned object as CSS variables on the grid container element.
 *
 * @param theme - The FusionBoard theme configuration.
 * @returns A record of AG Grid CSS variable names to values.
 */
export function createAgGridThemeOverrides(theme: ThemeConfig): Record<string, string> {
  return {
    '--ag-foreground-color': theme.colors.text,
    '--ag-background-color': theme.colors.background,
    '--ag-header-background-color': theme.colors.surface,
    '--ag-border-color': theme.colors.border,
    '--ag-row-hover-color': theme.colors.surface,
    '--ag-selected-row-background-color': `${theme.colors.primary}20`,
    '--ag-font-family': theme.typography.fontFamily,
    '--ag-grid-size': `${theme.spacing.sm}px`,
  };
}
