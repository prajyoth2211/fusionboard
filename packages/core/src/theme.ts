import type { ThemeConfig } from './types';

export const defaultLightTheme: ThemeConfig = {
  mode: 'light',
  colors: {
    primary: '#2563eb',
    background: '#ffffff',
    surface: '#f8fafc',
    text: '#111827',
    border: '#e5e7eb',
  },
  typography: {
    fontFamily: 'Inter, sans-serif',
  },
  spacing: {
    sm: 8,
    md: 16,
    lg: 24,
  },
};

export const defaultDarkTheme: ThemeConfig = {
  mode: 'dark',
  colors: {
    primary: '#3b82f6',
    background: '#0f172a',
    surface: '#1e293b',
    text: '#f1f5f9',
    border: '#334155',
  },
  typography: {
    fontFamily: 'Inter, sans-serif',
  },
  spacing: {
    sm: 8,
    md: 16,
    lg: 24,
  },
};

export function createTheme(
  overrides: Partial<ThemeConfig> & { mode: 'light' | 'dark' },
): ThemeConfig {
  const base = overrides.mode === 'dark' ? defaultDarkTheme : defaultLightTheme;
  return {
    ...base,
    ...overrides,
    colors: { ...base.colors, ...overrides.colors },
    typography: { ...base.typography, ...overrides.typography },
    spacing: { ...base.spacing, ...overrides.spacing },
  };
}

/**
 * Convert a ThemeConfig to CSS custom properties (FusionBoard namespace).
 * Apply these to a root element to theme all FusionBoard components.
 */
export function themeToCSSSVariables(theme: ThemeConfig): Record<string, string> {
  return {
    '--fb-color-primary': theme.colors.primary,
    '--fb-color-background': theme.colors.background,
    '--fb-color-surface': theme.colors.surface,
    '--fb-color-text': theme.colors.text,
    '--fb-color-border': theme.colors.border,
    '--fb-font-family': theme.typography.fontFamily,
    '--fb-spacing-sm': `${theme.spacing.sm}px`,
    '--fb-spacing-md': `${theme.spacing.md}px`,
    '--fb-spacing-lg': `${theme.spacing.lg}px`,
  };
}

/**
 * Map a ThemeConfig to PrimeNG CSS custom properties.
 * Apply to the document root to theme PrimeNG components.
 *
 * @example
 * const vars = themeToPrimeNGVariables(theme);
 * Object.entries(vars).forEach(([k, v]) => document.documentElement.style.setProperty(k, v));
 */
export function themeToPrimeNGVariables(theme: ThemeConfig): Record<string, string> {
  return {
    '--primary-color': theme.colors.primary,
    '--primary-color-text': '#ffffff',
    '--surface-a': theme.colors.background,
    '--surface-b': theme.colors.surface,
    '--surface-c': theme.colors.surface,
    '--surface-d': theme.colors.border,
    '--surface-e': theme.colors.background,
    '--surface-f': theme.colors.background,
    '--text-color': theme.colors.text,
    '--text-color-secondary': theme.colors.text + 'cc',
    '--font-family': theme.typography.fontFamily,
    '--surface-ground': theme.colors.background,
    '--surface-section': theme.colors.surface,
    '--surface-card': theme.colors.background,
    '--surface-overlay': theme.colors.background,
    '--surface-border': theme.colors.border,
    '--surface-hover': theme.colors.surface,
    '--content-padding': `${theme.spacing.md}px`,
    '--inline-spacing': `${theme.spacing.sm}px`,
    '--border-radius': '6px',
  };
}
