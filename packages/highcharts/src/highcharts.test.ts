import { describe, it, expect, vi } from 'vitest';
import {
  createHighchartsTheme,
  updateHighchartsFromGridSelection,
  applyHighchartsTheme,
} from './index';
import type { ThemeConfig } from '@fusionboard/core';

const testTheme: ThemeConfig = {
  mode: 'light',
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

describe('createHighchartsTheme', () => {
  it('should map theme colors to Highcharts options', () => {
    const hcTheme = createHighchartsTheme(testTheme);

    expect(hcTheme.chart).toBeDefined();
    expect((hcTheme.chart as any).backgroundColor).toBe('#fff');
    expect((hcTheme.colors as string[])[0]).toBe('#2563eb');
  });

  it('should map font family', () => {
    const hcTheme = createHighchartsTheme(testTheme);
    expect((hcTheme.chart as any).style.fontFamily).toBe('Inter');
  });

  it('should set axis colors', () => {
    const hcTheme = createHighchartsTheme(testTheme);
    expect((hcTheme.xAxis as any).gridLineColor).toBe('#e5e7eb');
    expect((hcTheme.yAxis as any).labels.style.color).toBe('#111');
  });
});

describe('updateHighchartsFromGridSelection', () => {
  it('should update chart data from selected rows', () => {
    const chart = {
      update: vi.fn(),
      series: [{ setData: vi.fn() }],
      container: document.createElement('div'),
    };

    const rows = [
      { product: 'A', revenue: 100 },
      { product: 'B', revenue: 200 },
    ];

    updateHighchartsFromGridSelection(chart, rows, {
      categoryField: 'product',
      valueField: 'revenue',
    });

    expect(chart.update).toHaveBeenCalledWith({ xAxis: { categories: ['A', 'B'] } }, false);
    expect(chart.series[0].setData).toHaveBeenCalledWith([100, 200]);
  });

  it('should use custom transform when provided', () => {
    const chart = {
      update: vi.fn(),
      series: [{ setData: vi.fn() }],
      container: document.createElement('div'),
    };

    updateHighchartsFromGridSelection(chart, [{ x: 1 }], {
      categoryField: 'x',
      valueField: 'x',
      transform: () => ({ categories: ['Custom'], data: [999] }),
    });

    expect(chart.series[0].setData).toHaveBeenCalledWith([999]);
  });
});

describe('applyHighchartsTheme', () => {
  it('should call Highcharts.setOptions with theme', () => {
    const highcharts = { setOptions: vi.fn() };
    applyHighchartsTheme(highcharts, testTheme);

    expect(highcharts.setOptions).toHaveBeenCalledTimes(1);
    const arg = highcharts.setOptions.mock.calls[0][0];
    expect(arg.chart).toBeDefined();
  });
});
