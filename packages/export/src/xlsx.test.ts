import { describe, it, expect, vi, beforeEach } from 'vitest';
import {
  exportToCsvStreaming,
  exportToXlsx,
  exportToPng,
  exportDashboardToPdf,
} from './index';

vi.mock('html2canvas', () => ({
  default: vi.fn(async () => ({
    width: 1,
    height: 1,
    toDataURL: () =>
      'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/p9sAAAAASUVORK5CYII=',
  })),
}));

describe('exportToCsvStreaming', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  it('should produce identical output to sync CSV for small data', async () => {
    const data = [
      { name: 'Alice', age: 30 },
      { name: 'Bob', age: 25 },
    ];

    const promise = exportToCsvStreaming(data);

    await vi.runAllTimersAsync();

    const csv = await promise;

    expect(csv).toBe('name,age\nAlice,30\nBob,25');
  });

  it('should handle empty data', async () => {
    const promise = exportToCsvStreaming([]);

    await vi.runAllTimersAsync();

    const csv = await promise;

    expect(csv).toBe('');
  });

  it('should call onProgress callback', async () => {
    const data = Array.from({ length: 100 }, (_, i) => ({
      id: i,
      val: `row${i}`,
    }));

    const onProgress = vi.fn();

    const promise = exportToCsvStreaming(data, {
      chunkSize: 50,
      onProgress,
    });

    await vi.runAllTimersAsync();

    await promise;

    expect(onProgress).toHaveBeenCalled();

    const lastCall =
      onProgress.mock.calls[onProgress.mock.calls.length - 1][0];

    expect(lastCall).toBe(1);
  });

  it('should respect custom delimiter', async () => {
    const data = [{ a: '1', b: '2' }];

    const promise = exportToCsvStreaming(data, {
      delimiter: ';',
    });

    await vi.runAllTimersAsync();

    const csv = await promise;

    expect(csv).toBe('a;b\n1;2');
  });

  it('should respect includeHeaders: false', async () => {
    const data = [{ x: 'hello' }];

    const promise = exportToCsvStreaming(data, {
      includeHeaders: false,
    });

    await vi.runAllTimersAsync();

    const csv = await promise;

    expect(csv).toBe('hello');
  });
});

describe('exportToXlsx', () => {
  it('should return a Blob', () => {
    const data = [{ name: 'Alice', age: 30 }];

    const blob = exportToXlsx(data);

    expect(blob).toBeInstanceOf(Blob);

    expect(blob.type).toBe(
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
    );

    expect(blob.size).toBeGreaterThan(0);
  });

  it('should handle empty data', () => {
    const blob = exportToXlsx([]);

    expect(blob.size).toBe(0);
  });

  it('should respect custom column definitions', () => {
    const data = [
      {
        name: 'Alice',
        age: 30,
        secret: 'x',
      },
    ];

    const blob = exportToXlsx(data, {
      columns: [
        {
          field: 'name',
          header: 'Full Name',
          width: 20,
        },
        {
          field: 'age',
          header: 'Age',
          type: 'number',
        },
      ],
    });

    expect(blob.size).toBeGreaterThan(0);
  });

  it('should handle date columns', () => {
    const data = [
      {
        event: 'Launch',
        date: '2024-03-15T10:30:00Z',
      },
    ];

    const blob = exportToXlsx(data, {
      columns: [
        {
          field: 'event',
          header: 'Event',
        },
        {
          field: 'date',
          header: 'Date',
          type: 'date',
        },
      ],
    });

    expect(blob.size).toBeGreaterThan(0);
  });

  it('should handle null/undefined values', () => {
    const data = [
      {
        a: null,
        b: undefined,
        c: 'ok',
      },
    ] as unknown as Record<string, unknown>[];

    const blob = exportToXlsx(data);

    expect(blob.size).toBeGreaterThan(0);
  });
});

describe('exportToPng', () => {
  it('should export element as PNG data URL', async () => {
    const el = document.createElement('div');

    const result = await exportToPng(el);

    expect(result).toContain('data:image/png;base64,');
  });
});

describe('exportDashboardToPdf', () => {
  it('should export dashboard elements to PDF without throwing', async () => {
    const el = document.createElement('div');

    await expect(
      exportDashboardToPdf({
        elements: [el],
      })
    ).resolves.not.toThrow();
  });
});