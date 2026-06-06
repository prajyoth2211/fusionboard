import { describe, it, expect, vi } from 'vitest';
import {
  captureAgGridState,
  applyAgGridState,
  createAgGridFusionAdapter,
  createAgGridThemeOverrides,
} from './index';
import type { GridState } from '@fusionboard/core';

function createMockGridApi() {
  const columnState = [
    { colId: 'name', width: 200, hide: false, pinned: null, sort: 'asc' as const, sortIndex: 0 },
    { colId: 'age', width: 100, hide: false, pinned: null, sort: null, sortIndex: null },
    { colId: 'hidden', width: 80, hide: true, pinned: null, sort: null, sortIndex: null },
  ];
  const filterModel = { name: { filterType: 'text', type: 'contains', filter: 'John' } };
  const selectedNodes = [{ id: 'row1' }, { id: 'row3' }];

  return {
    getColumnState: vi.fn(() => columnState),
    applyColumnState: vi.fn(() => true),
    getFilterModel: vi.fn(() => filterModel),
    setFilterModel: vi.fn(),
    getSelectedRows: vi.fn(() => [
      { id: 'row1', name: 'John' },
      { id: 'row3', name: 'Jane' },
    ]),
    getSelectedNodes: vi.fn(() => selectedNodes),
    forEachNode: vi.fn((cb: (node: { id: string; setSelected: (s: boolean) => void }) => void) => {
      ['row1', 'row2', 'row3'].forEach((id) => cb({ id, setSelected: vi.fn() }));
    }),
    paginationGetCurrentPage: vi.fn(() => 2),
    paginationGetPageSize: vi.fn(() => 25),
    paginationGoToPage: vi.fn(),
  };
}

describe('captureAgGridState', () => {
  it('should capture column state', () => {
    const api = createMockGridApi();
    const state = captureAgGridState(api as any);

    expect(state.columnState).toHaveLength(3);
    expect(state.columnState[0].colId).toBe('name');
    expect(state.columnState[0].width).toBe(200);
    expect(state.columnState[2].hide).toBe(true);
  });

  it('should capture sort model from columns with sort', () => {
    const api = createMockGridApi();
    const state = captureAgGridState(api as any);

    expect(state.sortModel).toHaveLength(1);
    expect(state.sortModel[0]).toEqual({ colId: 'name', sort: 'asc' });
  });

  it('should capture filter model', () => {
    const api = createMockGridApi();
    const state = captureAgGridState(api as any);

    expect(state.filterModel).toHaveProperty('name');
  });

  it('should capture selected row IDs', () => {
    const api = createMockGridApi();
    const state = captureAgGridState(api as any);

    expect(state.selectedRowIds).toEqual(['row1', 'row3']);
  });

  it('should capture pagination state', () => {
    const api = createMockGridApi();
    const state = captureAgGridState(api as any);

    expect(state.paginationPage).toBe(2);
    expect(state.paginationPageSize).toBe(25);
  });
});

describe('applyAgGridState', () => {
  it('should apply column state', () => {
    const api = createMockGridApi();
    const state: GridState = {
      columnState: [{ colId: 'name', width: 300 }],
      filterModel: {},
      sortModel: [],
    };

    applyAgGridState(api as any, state);

    expect(api.applyColumnState).toHaveBeenCalledWith({
      state: [{ colId: 'name', width: 300 }],
      applyOrder: true,
    });
  });

  it('should apply filter model', () => {
    const api = createMockGridApi();
    const filterModel = { age: { filterType: 'number', type: 'greaterThan', filter: 18 } };
    const state: GridState = { columnState: [], filterModel, sortModel: [] };

    applyAgGridState(api as any, state);

    expect(api.setFilterModel).toHaveBeenCalledWith(filterModel);
  });

  it('should apply selected rows', () => {
    const api = createMockGridApi();
    const state: GridState = {
      columnState: [],
      filterModel: {},
      sortModel: [],
      selectedRowIds: ['row2'],
    };

    applyAgGridState(api as any, state);

    expect(api.forEachNode).toHaveBeenCalled();
  });

  it('should apply pagination page', () => {
    const api = createMockGridApi();
    const state: GridState = {
      columnState: [],
      filterModel: {},
      sortModel: [],
      paginationPage: 5,
    };

    applyAgGridState(api as any, state);

    expect(api.paginationGoToPage).toHaveBeenCalledWith(5);
  });
});

describe('createAgGridFusionAdapter', () => {
  it('should capture state via adapter', () => {
    const api = createMockGridApi();
    const adapter = createAgGridFusionAdapter({ gridApi: api as any });
    const state = adapter.capture();

    expect(state.columnState).toHaveLength(3);
    expect(state.selectedRowIds).toBeDefined();
    expect(state.paginationPage).toBeDefined();
  });

  it('should exclude selection when trackSelection is false', () => {
    const api = createMockGridApi();
    const adapter = createAgGridFusionAdapter({ gridApi: api as any, trackSelection: false });
    const state = adapter.capture();

    expect(state.selectedRowIds).toBeUndefined();
  });

  it('should exclude pagination when trackPagination is false', () => {
    const api = createMockGridApi();
    const adapter = createAgGridFusionAdapter({ gridApi: api as any, trackPagination: false });
    const state = adapter.capture();

    expect(state.paginationPage).toBeUndefined();
    expect(state.paginationPageSize).toBeUndefined();
  });
});

describe('createAgGridThemeOverrides', () => {
  it('should generate AG Grid CSS variables from theme', () => {
    const theme = {
      mode: 'light' as const,
      colors: {
        primary: '#2563eb',
        background: '#fff',
        surface: '#f8fafc',
        text: '#111',
        border: '#e5e7eb',
      },
      typography: { fontFamily: 'Inter' },
      spacing: { sm: 8, md: 16, lg: 24 },
    };
    const overrides = createAgGridThemeOverrides(theme);

    expect(overrides['--ag-foreground-color']).toBe('#111');
    expect(overrides['--ag-background-color']).toBe('#fff');
    expect(overrides['--ag-font-family']).toBe('Inter');
    expect(overrides['--ag-grid-size']).toBe('8px');
  });
});
