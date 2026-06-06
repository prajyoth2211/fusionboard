# @fusionboard/angular

## 1.0.1

### Patch Changes

- 4b1506d: Fix Angular package build/runtime issues and improve export type compatibility.

## 1.0.0

### Minor Changes

- fe1302b: Initial release of FusionBoard — enterprise dashboard toolkit.
  - Core: ViewManager with middleware and schema migrations, typed EventBus, GridChartSync, storage adapters (localStorage, sessionStorage, IndexedDB, memory), theme system with PrimeNG support, system theme detection
  - React: FusionBoardProvider, useSavedViews (with loading/error states), useGridChartSync (with selfNotify option), useTheme, useSystemTheme, accessible SavedViewsDropdown with i18n and render props, ExportButton
  - Angular: Injectable FusionBoardService with RxJS observables, standalone SavedViewsDropdownComponent, ExportButtonComponent, fbAgGrid and fbChart directives
  - AG Grid: State capture/restore using real ag-grid-community types, theme variable mapping
  - Highcharts: Theme generation, grid-chart sync, SVG export
  - Chart.js: Theme generation, grid-chart sync, canvas export
  - Export: CSV (sync + streaming for large datasets), JSON, XLSX (zero-dep), PNG, PDF

### Patch Changes

- Updated dependencies [fe1302b]
  - @fusionboard/core@0.2.0
