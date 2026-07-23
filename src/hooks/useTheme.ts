import { useEffect, useState } from 'react';

export type Theme = 'light' | 'dark';
export type ThemePreference = 'system' | Theme;

const getInitialPreference = (): ThemePreference => {
  const saved = localStorage.getItem('iwaz-synapse-theme');
  if (saved === 'system' || saved === 'light' || saved === 'dark') return saved;
  return 'system';
};

const getSystemTheme = (): Theme =>
  typeof window.matchMedia === 'function' && window.matchMedia('(prefers-color-scheme: dark)').matches
    ? 'dark'
    : 'light';

export function useTheme() {
  const [themePreference, setThemePreference] = useState<ThemePreference>(getInitialPreference);
  const [systemTheme, setSystemTheme] = useState<Theme>(getSystemTheme);
  const theme: Theme = themePreference === 'system' ? systemTheme : themePreference;

  useEffect(() => {
    if (typeof window.matchMedia !== 'function') return undefined;
    const media = window.matchMedia('(prefers-color-scheme: dark)');
    const handleChange = (event: MediaQueryListEvent) => setSystemTheme(event.matches ? 'dark' : 'light');
    media.addEventListener?.('change', handleChange);
    return () => media.removeEventListener?.('change', handleChange);
  }, []);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    document.documentElement.style.colorScheme = theme;
    localStorage.setItem('iwaz-synapse-theme', themePreference);
  }, [theme, themePreference]);

  return {
    theme,
    themePreference,
    setThemePreference,
    toggleTheme: () => setThemePreference(theme === 'dark' ? 'light' : 'dark')
  };
}
