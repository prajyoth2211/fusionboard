import { describe, it, expect, vi } from 'vitest';
import {
  createChartJsTheme,
  getChartJsColorPalette,
  updateChartJsFromGridSelection,
  exportChartJsImage,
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

describe('createChartJsTheme', () => {
  it('should set font family', () => {
    const theme = createChartJsTheme(testTheme);
    expect(theme.font?.family).toBe('Inter');
  });

  it('should set text color', () => {
    const theme = createChartJsTheme(testTheme);
    expect(theme.color).toBe('#111');
  });

  it('should set tooltip colors', () => {
    const theme = createChartJsTheme(testTheme);
    expect(theme.plugins?.tooltip?.backgroundColor).toBe('#f8fafc');
    expect(theme.plugins?.tooltip?.bodyColor).toBe('#111');
  });

  it('should set scale grid color', () => {
    const theme = createChartJsTheme(testTheme);
    expect(theme.scale?.grid?.color).toBe('#e5e7eb');
  });
});

describe('getChartJsColorPalette', () => {
  it('should return an array of colors starting with primary', () => {
    const palette = getChartJsColorPalette(testTheme);
    expect(palette.length).toBeGreaterThan(0);
    expect(palette[0]).toBe('#2563eb');
  });
});

describe('updateChartJsFromGridSelection', () => {
  it('should update chart labels and data from rows', () => {
    const chart = {
      data: { labels: [] as string[], datasets: [{ data: [] as number[] }] },
      options: {},
      update: vi.fn(),
      toBase64Image: vi.fn(),
      canvas: document.createElement('canvas'),
    };

    const rows = [
      { product: 'X', revenue: 500 },
      { product: 'Y', revenue: 300 },
    ];

    updateChartJsFromGridSelection(chart, rows, {
      categoryField: 'product',
      valueField: 'revenue',
    });

    expect(chart.data.labels).toEqual(['X', 'Y']);
    expect(chart.data.datasets[0].data).toEqual([500, 300]);
    expect(chart.update).toHaveBeenCalled();
  });

  it('should use custom transform when provided', () => {
    const chart = {
      data: { labels: [] as string[], datasets: [{ data: [] as number[] }] },
      options: {},
      update: vi.fn(),
      toBase64Image: vi.fn(),
      canvas: document.createElement('canvas'),
    };

    updateChartJsFromGridSelection(chart, [{ a: 1 }], {
      categoryField: 'a',
      valueField: 'a',
      transform: () => ({ labels: ['Custom'], data: [42] }),
    });

    expect(chart.data.labels).toEqual(['Custom']);
    expect(chart.data.datasets[0].data).toEqual([42]);
    expect(chart.update).toHaveBeenCalled();
  });
});

describe('exportChartJsImage', () => {
  it('should call toBase64Image', () => {
    const chart = {
      data: { labels: [], datasets: [] },
      options: {},
      update: vi.fn(),
      toBase64Image: vi.fn(() => 'data:image/png;base64,abc'),
      canvas: document.createElement('canvas'),
    };

    const result = exportChartJsImage(chart);
    expect(result).toBe('data:image/png;base64,abc');
    expect(chart.toBase64Image).toHaveBeenCalledWith('image/png');
  });
});
