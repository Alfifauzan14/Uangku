import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { useColorScheme } from 'react-native';
import {
  categoryHuesDark,
  categoryHuesLight,
  darkPalette,
  lightPalette,
  type CategoryHuePair,
  type ThemePalette,
} from '../theme/colors';
import { getThemeModeSetting, setThemeModeSetting } from '../db/repositories/settingsRepo';
import { syncNativeThemeMode } from '../utils/nativeTheme';
import type { CategoryColorKey, ThemeMode } from '../types/models';

interface ThemeContextValue {
  themeMode: ThemeMode;
  isDark: boolean;
  colors: ThemePalette;
  categoryHues: Record<CategoryColorKey, CategoryHuePair>;
  setThemeMode: (mode: ThemeMode) => Promise<void>;
}

const ThemeContext = createContext<ThemeContextValue | undefined>(undefined);

export function ThemeProvider({
  children,
  initialThemeMode,
}: {
  children: React.ReactNode;
  initialThemeMode?: ThemeMode;
}) {
  const systemScheme = useColorScheme();
  const [themeMode, setThemeModeState] = useState<ThemeMode>(
    initialThemeMode ?? 'system'
  );

  useEffect(() => {
    if (initialThemeMode !== undefined) {
      return;
    }
    let mounted = true;
    getThemeModeSetting()
      .then((savedMode) => {
        if (mounted) {
          setThemeModeState(savedMode);
        }
      })
      .catch(() => {
        // Fallback to system theme when initial read fails
      });
    return () => {
      mounted = false;
    };
  }, [initialThemeMode]);

  useEffect(() => {
    syncNativeThemeMode(themeMode);
  }, [themeMode]);

  const isDark = useMemo(() => {
    if (themeMode === 'dark') {
      return true;
    }
    if (themeMode === 'light') {
      return false;
    }
    return systemScheme === 'dark';
  }, [themeMode, systemScheme]);

  const colors = isDark ? darkPalette : lightPalette;
  const categoryHues = isDark ? categoryHuesDark : categoryHuesLight;

  const setThemeMode = async (mode: ThemeMode) => {
    setThemeModeState(mode);
    syncNativeThemeMode(mode);
    try {
      await setThemeModeSetting(mode);
    } catch {
      // Keep UI responsive even if persistence fails
    }
  };

  const value = useMemo<ThemeContextValue>(
    () => ({
      themeMode,
      isDark,
      colors,
      categoryHues,
      setThemeMode,
    }),
    [themeMode, isDark, colors, categoryHues]
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useAppTheme(): ThemeContextValue {
  const ctx = useContext(ThemeContext);
  if (!ctx) {
    throw new Error('useAppTheme harus dipanggil di dalam ThemeProvider.');
  }
  return ctx;
}
