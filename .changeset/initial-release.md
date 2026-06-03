---
"@fusionboard/core": minor
"@fusionboard/react": minor
"@fusionboard/angular": minor
"@fusionboard/ag-grid": minor
"@fusionboard/highcharts": minor
"@fusionboard/chartjs": minor
"@fusionboard/export": minor
---

Initial release of FusionBoard — enterprise dashboard toolkit.

- Core: ViewManager with middleware and schema migrations, typed EventBus, GridChartSync, storage adapters (localStorage, sessionStorage, IndexedDB, memory), theme system with PrimeNG support, system theme detection
- React: FusionBoardProvider, useSavedViews (with loading/error states), useGridChartSync (with selfNotify option), useTheme, useSystemTheme, accessible SavedViewsDropdown with i18n and render props, ExportButton
- Angular: Injectable FusionBoardService with RxJS observables, standalone SavedViewsDropdownComponent, ExportButtonComponent, fbAgGrid and fbChart directives
- AG Grid: State capture/restore using real ag-grid-community types, theme variable mapping
- Highcharts: Theme generation, grid-chart sync, SVG export
- Chart.js: Theme generation, grid-chart sync, canvas export
- Export: CSV (sync + streaming for large datasets), JSON, XLSX (zero-dep), PNG, PDF
