# @fusionboard/chartjs

Chart.js adapter for FusionBoard — theme mapping, grid-chart sync, and image export.

## Installation

```bash
npm install @fusionboard/core @fusionboard/chartjs
```

## API

### createChartJsTheme(theme)

Generates Chart.js defaults from a FusionBoard ThemeConfig.

```typescript
import { createChartJsTheme, applyChartJsTheme, getChartJsColorPalette } from '@fusionboard/chartjs';

const defaults = createChartJsTheme(theme);
applyChartJsTheme(Chart.defaults, theme);
const palette = getChartJsColorPalette(theme);
```

### updateChartJsFromGridSelection(chart, rows, mapper)

Updates chart data from grid selection.

```typescript
updateChartJsFromGridSelection(chart, selectedRows, {
  categoryField: 'product',
  valueField: 'revenue',
});
```

### exportChartJsImage(chart)

Exports chart as a PNG data URL.

```typescript
const pngUrl = exportChartJsImage(chart);
```

## Peer Dependencies

- `@fusionboard/core` >= 0.1.0
- `chart.js` >= 4.0.0
