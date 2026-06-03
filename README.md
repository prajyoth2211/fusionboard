# FusionBoard

Enterprise dashboard toolkit that fills gaps around AG Grid, Highcharts, Chart.js, PrimeNG, Angular, and React. It provides reusable utilities for **saved views**, **grid-chart synchronization**, **unified export**, and **theme adapters**.

FusionBoard does not replace those libraries — it bridges them.

## Packages

| Package | Description |
|---------|-------------|
| `@fusionboard/core` | State engine, typed EventBus, storage adapters (localStorage, sessionStorage, IndexedDB, memory), ViewManager with middleware & schema migrations, theme system (incl. PrimeNG), system theme detection, GridChartSync |
| `@fusionboard/react` | Provider, hooks (`useSavedViews`, `useGridChartSync`, `useTheme`, `useSystemTheme`), accessible components with render props |
| `@fusionboard/angular` | Injectable service with RxJS observables, standalone components (`fb-saved-views`, `fb-export-button`), directives (`fbAgGrid`, `fbChart`) |
| `@fusionboard/ag-grid` | AG Grid state capture/restore using real `ag-grid-community` types |
| `@fusionboard/highcharts` | Highcharts theme mapping, grid-chart sync, image export |
| `@fusionboard/chartjs` | Chart.js theme mapping, grid-chart sync, image export |
| `@fusionboard/export` | Export to CSV (with streaming), JSON, XLSX, PNG, PDF |

## Quick Start

```bash
# Install core + your framework
npm install @fusionboard/core @fusionboard/react

# Install adapters you need
npm install @fusionboard/ag-grid @fusionboard/chartjs @fusionboard/export
```

### React Example

```tsx
import { LocalStorageAdapter } from '@fusionboard/core';
import { FusionBoardProvider, useSavedViews, SavedViewsDropdown } from '@fusionboard/react';

const storage = new LocalStorageAdapter('my-app');

function App() {
  return (
    <FusionBoardProvider storage={storage}>
      <Dashboard />
    </FusionBoardProvider>
  );
}

function Dashboard() {
  const { views, saveView, applyView, deleteView } = useSavedViews();
  // ... your dashboard with AG Grid + Chart.js
  return <SavedViewsDropdown onViewApplied={handleApply} onSaveCurrentView={getCurrentState} />;
}
```

### Angular Example

```typescript
import { LocalStorageAdapter } from '@fusionboard/core';
import { FusionBoardService } from '@fusionboard/angular';

const storage = new LocalStorageAdapter('my-app');
const fbService = new FusionBoardService({ storage });

// Save a view
await fbService.saveView('My View', dashboardState);

// Listen for grid selection changes
fbService.onGridSelection((rows) => updateChart(rows));
```

### Saved Views

```typescript
import { ViewManager, MemoryStorageAdapter } from '@fusionboard/core';

const manager = new ViewManager(new MemoryStorageAdapter());

// Save
await manager.saveView({ id: 'v1', name: 'Default', dashboardState, createdAt: '', updatedAt: '' });

// Restore
const view = await manager.applyView('v1');

// Export/Import
const json = await manager.exportViewState();
await manager.importViewState(json);
```

### AG Grid State

```typescript
import { captureAgGridState, applyAgGridState } from '@fusionboard/ag-grid';

// Capture column order, visibility, width, sort, filter, selection, pagination
const state = captureAgGridState(gridApi);

// Restore
applyAgGridState(gridApi, state);
```

### Theme System

```typescript
import { createTheme, themeToCSSSVariables } from '@fusionboard/core';
import { createAgGridThemeOverrides } from '@fusionboard/ag-grid';
import { createHighchartsTheme } from '@fusionboard/highcharts';
import { createChartJsTheme } from '@fusionboard/chartjs';

const theme = createTheme({ mode: 'dark' });

// Apply everywhere
const cssVars = themeToCSSSVariables(theme);       // CSS custom properties
const agGridVars = createAgGridThemeOverrides(theme); // AG Grid CSS variables
const hcTheme = createHighchartsTheme(theme);       // Highcharts theme object
const cjsTheme = createChartJsTheme(theme);         // Chart.js defaults
```

### Export

```typescript
import { exportToCsv, exportToJson, exportToPng, exportDashboardToPdf } from '@fusionboard/export';

exportToCsv(data, { filename: 'report.csv' });
exportToJson(data, 'report.json');
await exportToPng(element, 'chart.png');
await exportDashboardToPdf({ elements: [gridEl, chartEl], filename: 'dashboard.pdf' });
```

## Architecture

```
┌─────────────────────────────────────────────────┐
│                  Your Application                │
├──────────────┬──────────────────┬────────────────┤
│  @fb/react   │   @fb/angular    │   Direct use   │
├──────────────┴──────────────────┴────────────────┤
│                   @fb/core                        │
│  ViewManager │ EventBus │ Storage │ Theme         │
├──────────────┬──────────┬────────┬───────────────┤
│  @fb/ag-grid │ @fb/hc   │ @fb/cj │  @fb/export   │
└──────────────┴──────────┴────────┴───────────────┘
```

- **Core** is framework-agnostic — no React, Angular, or charting library dependencies
- **Adapters** (`ag-grid`, `highcharts`, `chartjs`) are optional peer dependencies
- **Framework packages** (`react`, `angular`) wrap core for idiomatic usage
- All packages are tree-shakeable with ESM + CJS dual builds

## Development

```bash
# Prerequisites
node >= 18
pnpm >= 9

# Setup
pnpm install

# Build all packages
pnpm build

# Run tests
pnpm test

# Run React demo
pnpm dev:react

# Run Angular demo
pnpm dev:angular

# Lint
pnpm lint

# Format
pnpm format
```

## Project Structure

```
fusionboard/
├── packages/
│   ├── core/          # State engine, storage, events, themes
│   ├── react/         # React provider, hooks, components
│   ├── angular/       # Angular service, directives
│   ├── ag-grid/       # AG Grid adapter
│   ├── highcharts/    # Highcharts adapter
│   ├── chartjs/       # Chart.js adapter
│   └── export/        # CSV, JSON, PNG, PDF export
├── examples/
│   ├── react-demo/    # Vite + React + AG Grid + Chart.js
│   └── angular-demo/  # Angular + AG Grid + Chart.js
├── .changeset/        # Changeset config for versioning
└── .github/workflows/ # CI pipeline
```

## Roadmap

- [ ] PrimeNG theme adapter
- [ ] Undo/redo for view state changes
- [ ] Real-time collaboration via WebSocket sync
- [ ] Dashboard layout persistence (grid positions, panel sizes)
- [ ] Plugin system for custom adapters
- [ ] Storybook documentation site
- [ ] XLSX export support
- [ ] Server-side storage adapter (REST API)
- [ ] View sharing via URL encoding
- [ ] Drag-and-drop dashboard builder components

## License

MIT
