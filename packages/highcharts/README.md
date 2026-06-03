# @fusionboard/highcharts

Highcharts adapter for FusionBoard — theme mapping, grid-chart sync, and image export.

## Installation

```bash
npm install @fusionboard/core @fusionboard/highcharts
```

## API

### createHighchartsTheme(theme)

Generates a Highcharts theme object from a FusionBoard ThemeConfig.

```typescript
import { createHighchartsTheme, applyHighchartsTheme } from '@fusionboard/highcharts';

const hcTheme = createHighchartsTheme(theme);
applyHighchartsTheme(Highcharts, theme);
```

### updateHighchartsFromGridSelection(chart, rows, mapper)

Updates chart data from grid selection.

```typescript
updateHighchartsFromGridSelection(chart, selectedRows, {
  categoryField: 'product',
  valueField: 'revenue',
});
```

### exportHighchartsImage(chart)

Exports chart as an SVG data URL.

```typescript
const svgUrl = exportHighchartsImage(chart);
```

## Peer Dependencies

- `@fusionboard/core` >= 0.1.0
- `highcharts` >= 10.0.0
