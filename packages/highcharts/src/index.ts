import type { ThemeConfig } from '@fusionboard/core';

export interface HighchartsInstance {
  update(options: Record<string, unknown>, redraw?: boolean): void;
  series: Array<{
    setData(data: unknown[], redraw?: boolean): void;
  }>;
  container: HTMLElement;
}

export interface HighchartsStatic {
  setOptions(options: Record<string, unknown>): void;
}

export interface DataMapper<T = unknown> {
  categoryField: string;
  valueField: string;
  transform?: (rows: T[]) => { categories: string[]; data: number[] };
}

export function createHighchartsTheme(theme: ThemeConfig): Record<string, unknown> {
  return {
    chart: {
      backgroundColor: theme.colors.background,
      style: {
        fontFamily: theme.typography.fontFamily,
        color: theme.colors.text,
      },
    },
    title: {
      style: {
        color: theme.colors.text,
        fontFamily: theme.typography.fontFamily,
      },
    },
    subtitle: {
      style: {
        color: theme.colors.text,
      },
    },
    xAxis: {
      labels: { style: { color: theme.colors.text } },
      lineColor: theme.colors.border,
      tickColor: theme.colors.border,
      gridLineColor: theme.colors.border,
    },
    yAxis: {
      labels: { style: { color: theme.colors.text } },
      lineColor: theme.colors.border,
      tickColor: theme.colors.border,
      gridLineColor: theme.colors.border,
      title: { style: { color: theme.colors.text } },
    },
    legend: {
      itemStyle: { color: theme.colors.text },
      itemHoverStyle: { color: theme.colors.primary },
    },
    tooltip: {
      backgroundColor: theme.colors.surface,
      style: { color: theme.colors.text },
      borderColor: theme.colors.border,
    },
    colors: [
      theme.colors.primary,
      '#10b981',
      '#f59e0b',
      '#ef4444',
      '#8b5cf6',
      '#ec4899',
      '#06b6d4',
      '#84cc16',
    ],
  };
}

export function updateHighchartsFromGridSelection<T extends Record<string, unknown>>(
  chart: HighchartsInstance,
  selectedRows: T[],
  mapper: DataMapper<T>,
): void {
  if (mapper.transform) {
    const transformed = mapper.transform(selectedRows);
    chart.update(
      {
        xAxis: { categories: transformed.categories },
      },
      false,
    );
    if (chart.series[0]) {
      chart.series[0].setData(transformed.data);
    }
    return;
  }

  const categories = selectedRows.map((row) => String(row[mapper.categoryField] ?? ''));
  const data = selectedRows.map((row) => Number(row[mapper.valueField] ?? 0));

  chart.update(
    {
      xAxis: { categories },
    },
    false,
  );
  if (chart.series[0]) {
    chart.series[0].setData(data);
  }
}

export function exportHighchartsImage(chart: HighchartsInstance): string | null {
  const svg = chart.container.querySelector('svg');
  if (!svg) return null;

  const serializer = new XMLSerializer();
  const svgString = serializer.serializeToString(svg);
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svgString)}`;
}

export function applyHighchartsTheme(
  highcharts: HighchartsStatic,
  theme: ThemeConfig,
): void {
  const hcTheme = createHighchartsTheme(theme);
  highcharts.setOptions(hcTheme);
}
