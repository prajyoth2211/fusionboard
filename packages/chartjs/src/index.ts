import type { ThemeConfig } from '@fusionboard/core';

export interface ChartJsInstance {
  data: {
    labels?: string[];
    datasets: Array<{
      data: number[];
      backgroundColor?: string | string[];
      borderColor?: string | string[];
      [key: string]: unknown;
    }>;
  };
  options: Record<string, unknown>;
  update(mode?: string): void;
  toBase64Image(type?: string, quality?: number): string;
  canvas: HTMLCanvasElement;
}

export interface ChartJsDefaults {
  font: { family?: string; size?: number };
  color?: string;
  backgroundColor?: string;
  borderColor?: string;
  plugins: {
    legend?: { labels?: { color?: string } };
    tooltip?: {
      backgroundColor?: string;
      titleColor?: string;
      bodyColor?: string;
      borderColor?: string;
    };
  };
  scale?: {
    grid?: { color?: string };
    ticks?: { color?: string };
  };
}

export interface ChartJsDataMapper<T = unknown> {
  categoryField: string;
  valueField: string;
  transform?: (rows: T[]) => { labels: string[]; data: number[] };
}

export function createChartJsTheme(theme: ThemeConfig): Partial<ChartJsDefaults> {
  return {
    font: {
      family: theme.typography.fontFamily,
    },
    color: theme.colors.text,
    backgroundColor: theme.colors.background,
    borderColor: theme.colors.border,
    plugins: {
      legend: {
        labels: { color: theme.colors.text },
      },
      tooltip: {
        backgroundColor: theme.colors.surface,
        titleColor: theme.colors.text,
        bodyColor: theme.colors.text,
        borderColor: theme.colors.border,
      },
    },
    scale: {
      grid: { color: theme.colors.border },
      ticks: { color: theme.colors.text },
    },
  };
}

export function getChartJsColorPalette(theme: ThemeConfig): string[] {
  return [
    theme.colors.primary,
    '#10b981',
    '#f59e0b',
    '#ef4444',
    '#8b5cf6',
    '#ec4899',
    '#06b6d4',
    '#84cc16',
  ];
}

export function updateChartJsFromGridSelection<T extends Record<string, unknown>>(
  chart: ChartJsInstance,
  selectedRows: T[],
  mapper: ChartJsDataMapper<T>,
): void {
  if (mapper.transform) {
    const transformed = mapper.transform(selectedRows);
    chart.data.labels = transformed.labels;
    if (chart.data.datasets[0]) {
      chart.data.datasets[0].data = transformed.data;
    }
    chart.update();
    return;
  }

  const labels = selectedRows.map((row) => String(row[mapper.categoryField] ?? ''));
  const data = selectedRows.map((row) => Number(row[mapper.valueField] ?? 0));

  chart.data.labels = labels;
  if (chart.data.datasets[0]) {
    chart.data.datasets[0].data = data;
  }
  chart.update();
}

export function exportChartJsImage(chart: ChartJsInstance, type = 'image/png'): string {
  return chart.toBase64Image(type);
}

export function applyChartJsTheme(defaults: ChartJsDefaults, theme: ThemeConfig): void {
  const themeConfig = createChartJsTheme(theme);
  if (themeConfig.font) {
    Object.assign(defaults.font, themeConfig.font);
  }
  if (themeConfig.color) defaults.color = themeConfig.color;
  if (themeConfig.plugins) {
    Object.assign(defaults.plugins, themeConfig.plugins);
  }
}
