# @fusionboard/ag-grid

AG Grid adapter for FusionBoard — state capture/restore and theme mapping.

## Installation

```bash
npm install @fusionboard/core @fusionboard/ag-grid
```

## API

### captureAgGridState(gridApi)

Captures column order, visibility, width, sort, filter, selection, and pagination.

```typescript
import { captureAgGridState } from '@fusionboard/ag-grid';

const state = captureAgGridState(gridApi);
```

### applyAgGridState(gridApi, state)

Restores a previously captured state.

```typescript
import { applyAgGridState } from '@fusionboard/ag-grid';

applyAgGridState(gridApi, savedState);
```

### createAgGridFusionAdapter(config)

Convenience wrapper with capture/apply/getSelectedRows.

```typescript
const adapter = createAgGridFusionAdapter({ gridApi, trackSelection: true });
const state = adapter.capture();
adapter.apply(state);
```

### createAgGridThemeOverrides(theme)

Maps a FusionBoard ThemeConfig to AG Grid CSS custom properties.

```typescript
const vars = createAgGridThemeOverrides(theme);
Object.entries(vars).forEach(([k, v]) => gridEl.style.setProperty(k, v));
```

## Peer Dependencies

- `@fusionboard/core` >= 0.1.0
- `ag-grid-community` >= 30.0.0
