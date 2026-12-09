import { beforeEach, describe, expect, it, vi } from 'vitest';
import { syncNativeThemeMode } from '../nativeTheme';

const setThemeModeMock = vi.hoisted(() => vi.fn());

vi.mock('react-native', () => ({
  Platform: { OS: 'android' },
  NativeModules: {
    UangkuNativeTheme: {
      setThemeMode: setThemeModeMock,
    },
  },
}));

describe('nativeTheme', () => {
  beforeEach(() => {
    setThemeModeMock.mockReset();
  });

  it('forwards theme mode changes to UangkuNativeTheme on Android', () => {
    syncNativeThemeMode('light');
    syncNativeThemeMode('dark');
    syncNativeThemeMode('system');

    expect(setThemeModeMock).toHaveBeenNthCalledWith(1, 'light');
    expect(setThemeModeMock).toHaveBeenNthCalledWith(2, 'dark');
    expect(setThemeModeMock).toHaveBeenNthCalledWith(3, 'system');
  });
});
