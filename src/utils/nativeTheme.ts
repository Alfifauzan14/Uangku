import { NativeModules, Platform } from 'react-native';
import type { ThemeMode } from '../types/models';

interface UangkuNativeThemeModule {
  setThemeMode: (mode: ThemeMode) => void;
}

export function syncNativeThemeMode(mode: ThemeMode): void {
  if (Platform.OS !== 'android') {
    return;
  }
  const nativeModule = NativeModules.UangkuNativeTheme as
    | UangkuNativeThemeModule
    | undefined;
  try {
    nativeModule?.setThemeMode(mode);
  } catch {
    // Keep JS theme responsive if native module is unavailable
  }
}
