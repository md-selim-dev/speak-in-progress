/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';

export type AppTheme = 'obsidian' | 'sage-mist';

const THEME_STORAGE_KEY = 'speak_in_progress_theme';

interface ThemeContextValue {
  theme: AppTheme;
  isSageMist: boolean;
  setTheme: (theme: AppTheme) => void;
  toggleTheme: () => void;
}

const ThemeContext = createContext<ThemeContextValue>({
  theme: 'obsidian',
  isSageMist: false,
  setTheme: () => {},
  toggleTheme: () => {},
});

function readInitialTheme(): AppTheme {
  if (typeof window === 'undefined') return 'obsidian';
  try {
    const attr = document.documentElement.getAttribute('data-theme');
    if (attr === 'sage-mist' || attr === 'obsidian') return attr;
    const saved = window.localStorage.getItem(THEME_STORAGE_KEY);
    if (saved === 'sage-mist') return 'sage-mist';
  } catch {
    // ignore storage restrictions
  }
  return 'obsidian';
}

function applyThemeToDocument(theme: AppTheme) {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  root.setAttribute('data-theme', theme);
  root.style.colorScheme = theme === 'sage-mist' ? 'light' : 'dark';

  const colorSchemeMeta = document.querySelector('meta[name="color-scheme"]');
  if (colorSchemeMeta) {
    colorSchemeMeta.setAttribute('content', theme === 'sage-mist' ? 'light' : 'dark');
  }

  const themeColorMeta = document.querySelector('meta[name="theme-color"]');
  if (themeColorMeta) {
    themeColorMeta.setAttribute('content', theme === 'sage-mist' ? '#E8F0EC' : '#030705');
  }
}

export const ThemeProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [theme, setThemeState] = useState<AppTheme>(readInitialTheme);

  useEffect(() => {
    applyThemeToDocument(theme);
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch {
      // ignore
    }
  }, [theme]);

  const setTheme = useCallback((next: AppTheme) => {
    setThemeState(next);
  }, []);

  const toggleTheme = useCallback(() => {
    setThemeState((prev) => (prev === 'obsidian' ? 'sage-mist' : 'obsidian'));
  }, []);

  return (
    <ThemeContext.Provider
      value={{
        theme,
        isSageMist: theme === 'sage-mist',
        setTheme,
        toggleTheme,
      }}
    >
      {children}
    </ThemeContext.Provider>
  );
};

export function useTheme(): ThemeContextValue {
  return useContext(ThemeContext);
}
