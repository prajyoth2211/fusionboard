import { describe, it, expect } from 'vitest';
import {
  createTheme,
  themeToCSSSVariables,
  themeToPrimeNGVariables,
  defaultLightTheme,
  defaultDarkTheme,
} from './theme';

describe('Theme', () => {
  it('should create a light theme with defaults', () => {
    const theme = createTheme({ mode: 'light' });
    expect(theme.mode).toBe('light');
    expect(theme.colors.background).toBe('#ffffff');
  });

  it('should create a dark theme with defaults', () => {
    const theme = createTheme({ mode: 'dark' });
    expect(theme.mode).toBe('dark');
    expect(theme.colors.background).toBe('#0f172a');
  });

  it('should merge partial overrides', () => {
    const theme = createTheme({
      mode: 'light',
      colors: { primary: '#ff0000' },
    } as Parameters<typeof createTheme>[0]);
    expect(theme.colors.primary).toBe('#ff0000');
    expect(theme.colors.background).toBe('#ffffff');
  });

  it('should generate CSS custom properties', () => {
    const vars = themeToCSSSVariables(defaultLightTheme);
    expect(vars['--fb-color-primary']).toBe('#2563eb');
    expect(vars['--fb-font-family']).toBe('Inter, sans-serif');
    expect(vars['--fb-spacing-md']).toBe('16px');
  });

  it('should generate PrimeNG CSS variables', () => {
    const vars = themeToPrimeNGVariables(defaultLightTheme);
    expect(vars['--primary-color']).toBe('#2563eb');
    expect(vars['--text-color']).toBe('#111827');
    expect(vars['--font-family']).toBe('Inter, sans-serif');
    expect(vars['--surface-border']).toBe('#e5e7eb');
  });

  it('should have different colors for light vs dark defaults', () => {
    expect(defaultLightTheme.colors.background).not.toBe(defaultDarkTheme.colors.background);
    expect(defaultLightTheme.colors.text).not.toBe(defaultDarkTheme.colors.text);
  });
});
