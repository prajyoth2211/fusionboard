import type { ThemeConfig } from './types';
import { defaultLightTheme, defaultDarkTheme } from './theme';

/**
 * Detects the OS-level color scheme preference using matchMedia.
 * Returns 'dark' if the user prefers dark mode, 'light' otherwise.
 */
export function getSystemThemeMode(): 'light' | 'dark' {
  if (typeof window === 'undefined' || !window.matchMedia) return 'light';
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

/**
 * Returns the appropriate default theme based on the OS preference.
 */
export function getSystemTheme(): ThemeConfig {
  return getSystemThemeMode() === 'dark' ? defaultDarkTheme : defaultLightTheme;
}

/**
 * Subscribes to OS-level color scheme changes.
 * Calls the handler immediately with the current preference, then again on every change.
 *
 * @returns An unsubscribe function.
 * @example
 * const unsub = onSystemThemeChange((mode) => {
 *   setTheme(mode === 'dark' ? darkTheme : lightTheme);
 * });
 */
export function onSystemThemeChange(handler: (mode: 'light' | 'dark') => void): () => void {
  if (typeof window === 'undefined' || !window.matchMedia) {
    handler('light');
    return () => {};
  }

  const mql = window.matchMedia('(prefers-color-scheme: dark)');

  const listener = (e: MediaQueryListEvent) => {
    handler(e.matches ? 'dark' : 'light');
  };

  handler(mql.matches ? 'dark' : 'light');
  mql.addEventListener('change', listener);

  return () => mql.removeEventListener('change', listener);
}
