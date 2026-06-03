import { createContext, useContext, useMemo, type ReactNode } from 'react';
import {
  ViewManager,
  EventBus,
  MemoryStorageAdapter,
  type StorageAdapter,
  type ThemeConfig,
  defaultLightTheme,
} from '@fusionboard/core';

export interface FusionBoardContextValue {
  viewManager: ViewManager;
  eventBus: EventBus;
  theme: ThemeConfig;
  setTheme: (theme: ThemeConfig) => void;
}

const FusionBoardContext = createContext<FusionBoardContextValue | null>(null);

export interface FusionBoardProviderProps {
  children: ReactNode;
  storage?: StorageAdapter;
  theme?: ThemeConfig;
  onThemeChange?: (theme: ThemeConfig) => void;
}

export function FusionBoardProvider({
  children,
  storage,
  theme = defaultLightTheme,
  onThemeChange,
}: FusionBoardProviderProps) {
  const value = useMemo(() => {
    const eventBus = new EventBus();
    const storageAdapter = storage ?? new MemoryStorageAdapter();
    const viewManager = new ViewManager(storageAdapter, eventBus);

    return {
      viewManager,
      eventBus,
      theme,
      setTheme: (newTheme: ThemeConfig) => {
        onThemeChange?.(newTheme);
        eventBus.emit('theme:changed', newTheme);
      },
    };
  }, [storage]);

  const contextValue = useMemo(
    () => ({ ...value, theme }),
    [value, theme],
  );

  return (
    <FusionBoardContext.Provider value={contextValue}>
      {children}
    </FusionBoardContext.Provider>
  );
}

export function useFusionBoardContext(): FusionBoardContextValue {
  const ctx = useContext(FusionBoardContext);
  if (!ctx) {
    throw new Error('useFusionBoard must be used within a FusionBoardProvider');
  }
  return ctx;
}
