import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { useState, type ReactNode } from 'react';
import {
  MemoryStorageAdapter,
  defaultLightTheme,
  type ThemeConfig,
  type SavedView,
  type DashboardState,
} from '@fusionboard/core';
import { FusionBoardProvider } from './context';
import { useSavedViews, useTheme, useGridChartSync } from './hooks';

const storage = new MemoryStorageAdapter();

function wrapper({ children }: { children: ReactNode }) {
  return <FusionBoardProvider storage={storage}>{children}</FusionBoardProvider>;
}

function ThemeWrapper({ children }: { children: ReactNode }) {
  const [theme, setTheme] = useState<ThemeConfig>(defaultLightTheme);
  return (
    <FusionBoardProvider storage={storage} theme={theme} onThemeChange={setTheme}>
      {children}
    </FusionBoardProvider>
  );
}

function createView(id: string, name: string): SavedView {
  const dashboardState: DashboardState = {
    id: `state_${id}`,
    name,
    createdAt: '2024-01-01T00:00:00.000Z',
    updatedAt: '2024-01-01T00:00:00.000Z',
  };
  return {
    id,
    name,
    dashboardState,
    createdAt: '2024-01-01T00:00:00.000Z',
    updatedAt: '2024-01-01T00:00:00.000Z',
  };
}

describe('useSavedViews', () => {
  beforeEach(async () => {
    await storage.clear();
  });

  it('should start with empty views', () => {
    const { result } = renderHook(() => useSavedViews(), { wrapper });
    expect(result.current.views).toEqual([]);
    expect(result.current.activeViewId).toBeNull();
    expect(result.current.isLoading).toBe(false);
    expect(result.current.error).toBeNull();
  });

  it('should save and retrieve a view', async () => {
    const { result } = renderHook(() => useSavedViews(), { wrapper });

    await act(async () => {
      await result.current.saveView(createView('v1', 'Test'));
    });

    expect(result.current.views).toHaveLength(1);
    expect(result.current.views[0].name).toBe('Test');
  });

  it('should delete a view', async () => {
    const { result } = renderHook(() => useSavedViews(), { wrapper });

    await act(async () => {
      await result.current.saveView(createView('v1', 'Test'));
    });

    await act(async () => {
      await result.current.deleteView('v1');
    });

    expect(result.current.views).toHaveLength(0);
  });

  it('should apply a view and set activeViewId', async () => {
    const { result } = renderHook(() => useSavedViews(), { wrapper });

    await act(async () => {
      await result.current.saveView(createView('v1', 'Test'));
    });

    let applied: SavedView | null = null;
    await act(async () => {
      applied = await result.current.applyView('v1');
    });

    expect(applied).not.toBeNull();
    expect(result.current.activeViewId).toBe('v1');
  });

  it('should export and import views', async () => {
    const { result } = renderHook(() => useSavedViews(), { wrapper });

    await act(async () => {
      await result.current.saveView(createView('v1', 'View 1'));
      await result.current.saveView(createView('v2', 'View 2'));
    });

    let json = '';
    await act(async () => {
      json = await result.current.exportViews();
    });

    await act(async () => {
      await storage.clear();
    });

    await act(async () => {
      await result.current.importViews(json);
    });

    expect(result.current.views).toHaveLength(2);
  });

  it('should clear error with clearError', async () => {
    const { result } = renderHook(() => useSavedViews(), { wrapper });

    await act(async () => {
      try {
        await result.current.importViews('not valid json {}');
      } catch {
        // expected
      }
    });

    expect(result.current.error).not.toBeNull();

    act(() => {
      result.current.clearError();
    });

    expect(result.current.error).toBeNull();
  });
});

describe('useTheme', () => {
  it('should return default light theme', () => {
    const { result } = renderHook(() => useTheme(), { wrapper });
    expect(result.current.theme.mode).toBe('light');
  });

  it('should toggle theme', () => {
    const { result } = renderHook(() => useTheme(), { wrapper: ThemeWrapper });

    act(() => {
      result.current.toggleTheme();
    });

    expect(result.current.theme.mode).toBe('dark');
  });
});

describe('useGridChartSync', () => {
  it('should not self-notify on emitSelection', async () => {
    vi.useFakeTimers();
    const handler = vi.fn();

    const { result } = renderHook(() => useGridChartSync(handler, 0), { wrapper });

    act(() => {
      result.current.emitSelectionImmediate([1, 2, 3]);
    });

    // Handler should NOT be called because we emitted from the same hook
    expect(handler).not.toHaveBeenCalled();

    vi.useRealTimers();
  });
});
