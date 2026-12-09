import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
  useColorScheme,
} from 'react-native';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import {
  useFonts,
  Manrope_400Regular,
  Manrope_500Medium,
  Manrope_600SemiBold,
} from '@expo-google-fonts/manrope';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { LockProvider, useAppLock } from '../src/context/LockContext';
import { ThemeProvider, useAppTheme } from '../src/context/ThemeContext';
import { AppEntranceView } from '../src/components/AppEntranceView';
import { getDatabase } from '../src/db/client';
import { getThemeModeSetting } from '../src/db/repositories/settingsRepo';
import type { ThemeMode } from '../src/types/models';
import LockScreen from './lock';

void SplashScreen.preventAutoHideAsync().catch(() => {
  // Ignore when native splash screen is unavailable on web or dev reload
});

function RootNavigator() {
  const { colors, isDark } = useAppTheme();
  const { isLocked, loading: lockLoading } = useAppLock();

  const screenOptions = useMemo(
    () => ({
      headerStyle: { backgroundColor: colors.ground },
      headerTintColor: colors.text,
      headerShadowVisible: false,
      contentStyle: { backgroundColor: colors.ground },
    }),
    [colors.ground, colors.text]
  );

  if (isLocked && !lockLoading) {
    return <LockScreen />;
  }

  return (
    <>
      <StatusBar style={isDark ? 'light' : 'dark'} />
      <Stack screenOptions={screenOptions}>
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen
          name="transaction/form"
          options={{
            title: 'Catat transaksi',
            presentation: 'modal',
          }}
        />
        <Stack.Screen
          name="transaction/[id]"
          options={{
            title: 'Detail transaksi',
          }}
        />
        <Stack.Screen
          name="categories/index"
          options={{
            title: 'Kelola kategori',
          }}
        />
        <Stack.Screen
          name="recurring/index"
          options={{
            title: 'Transaksi berulang',
          }}
        />
      </Stack>
    </>
  );
}

export default function RootLayout() {
  const systemScheme = useColorScheme();
  const [fontsLoaded, fontError] = useFonts({
    Manrope_400Regular,
    Manrope_500Medium,
    Manrope_600SemiBold,
  });
  const [dbReady, setDbReady] = useState(false);
  const [dbError, setDbError] = useState<string | null>(null);
  const [initialThemeMode, setInitialThemeMode] = useState<ThemeMode | null>(
    null
  );
  const [nativeSplashHidden, setNativeSplashHidden] = useState(
    Platform.OS === 'web'
  );
  const splashHiddenRef = useRef(false);

  const hideNativeSplash = useCallback(() => {
    if (splashHiddenRef.current) {
      return;
    }
    splashHiddenRef.current = true;
    void SplashScreen.hideAsync()
      .catch(() => {})
      .finally(() => {
        setNativeSplashHidden(true);
      });
  }, []);

  const initApp = useCallback(() => {
    let cancelled = false;
    setDbError(null);
    Promise.all([
      getDatabase(),
      getThemeModeSetting().catch(() => 'system' as ThemeMode),
    ])
      .then(([, savedThemeMode]) => {
        if (cancelled) {
          return;
        }
        setInitialThemeMode(savedThemeMode);
        setDbReady(true);
      })
      .catch((err) => {
        if (cancelled) {
          return;
        }
        setDbError(
          err instanceof Error
            ? err.message
            : 'Gagal membuka penyimpanan data perangkat.'
        );
      });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => initApp(), [initApp]);

  const resolvedThemeMode = initialThemeMode ?? 'system';
  const isDark =
    resolvedThemeMode === 'dark'
      ? true
      : resolvedThemeMode === 'light'
        ? false
        : systemScheme === 'dark';
  const rootBackground = isDark ? '#0C0E0D' : '#F6F7F4';

  if (dbError) {
    const textColor = isDark ? '#F7F9F7' : '#121413';
    const mutedColor = isDark ? '#A4ACA6' : '#555C57';
    return (
      <View
        key="app-error"
        onLayout={hideNativeSplash}
        style={[styles.errorContainer, { backgroundColor: rootBackground }]}
      >
        <Text style={[styles.errorTitle, { color: textColor }]}>
          Gagal memuat data
        </Text>
        <Text
          style={[
            styles.errorSubtitle,
            { color: mutedColor, textAlign: 'center', paddingHorizontal: 24 },
          ]}
        >
          {dbError}
        </Text>
        <Pressable
          accessibilityRole="button"
          onPress={initApp}
          style={styles.retryButton}
        >
          <Text style={styles.retryButtonText}>Coba lagi</Text>
        </Pressable>
      </View>
    );
  }

  const appReady =
    (fontsLoaded || Boolean(fontError)) && dbReady && initialThemeMode !== null;

  if (!appReady) {
    return (
      <View
        style={[styles.rootContainer, { backgroundColor: rootBackground }]}
      />
    );
  }

  return (
    <View
      key="app-root"
      onLayout={hideNativeSplash}
      style={[styles.rootContainer, { backgroundColor: rootBackground }]}
    >
      <SafeAreaProvider>
        <ThemeProvider initialThemeMode={initialThemeMode}>
          <LockProvider>
            <AppEntranceView startAnimation={nativeSplashHidden}>
              <RootNavigator />
            </AppEntranceView>
          </LockProvider>
        </ThemeProvider>
      </SafeAreaProvider>
    </View>
  );
}

const styles = StyleSheet.create({
  rootContainer: {
    flex: 1,
  },
  errorContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  errorTitle: {
    fontSize: 26,
    fontWeight: '700',
    letterSpacing: -0.5,
  },
  errorSubtitle: {
    fontSize: 14,
    fontWeight: '500',
  },
  retryButton: {
    marginTop: 16,
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 12,
    backgroundColor: '#C5F02E',
  },
  retryButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#121413',
  },
});
