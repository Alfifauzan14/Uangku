import React, { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Animated,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
  useColorScheme,
} from 'react-native';
import { Stack } from 'expo-router';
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
import LockScreen from './lock';

function RootNavigator() {
  const { colors, isDark } = useAppTheme();
  const { isLocked, loading: lockLoading } = useAppLock();

  if (isLocked && !lockLoading) {
    return <LockScreen />;
  }

  return (
    <>
      <StatusBar style={isDark ? 'light' : 'dark'} />
      <Stack
        screenOptions={{
          headerStyle: { backgroundColor: colors.ground },
          headerTintColor: colors.text,
          headerShadowVisible: false,
          contentStyle: { backgroundColor: colors.ground },
        }}
      >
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

function AppSplash() {
  const isDark = useColorScheme() === 'dark';
  const pulse = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, {
          toValue: 1,
          duration: 850,
          useNativeDriver: Platform.OS !== 'web',
        }),
        Animated.timing(pulse, {
          toValue: 0,
          duration: 850,
          useNativeDriver: Platform.OS !== 'web',
        }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [pulse]);

  const scale = pulse.interpolate({
    inputRange: [0, 1],
    outputRange: [1, 1.06],
  });
  const opacity = pulse.interpolate({
    inputRange: [0, 1],
    outputRange: [0.9, 1],
  });

  const background = isDark ? '#0C0E0D' : '#F6F7F4';
  const textColor = isDark ? '#F7F9F7' : '#121413';
  const mutedColor = isDark ? '#A4ACA6' : '#555C57';

  return (
    <View style={[styles.loadingContainer, { backgroundColor: background }]}>
      <Animated.View
        style={[
          styles.splashLogo,
          { transform: [{ scale }], opacity },
        ]}
      >
        <Text style={styles.splashLogoMark}>U</Text>
      </Animated.View>
      <Text style={[styles.splashTitle, { color: textColor }]}>Uangku</Text>
      <Text style={[styles.splashSubtitle, { color: mutedColor }]}>
        Catatan keuangan pribadi
      </Text>
      <ActivityIndicator
        size="small"
        color={isDark ? '#C5F02E' : '#4A7C10'}
        style={styles.splashSpinner}
      />
    </View>
  );
}

export default function RootLayout() {
  const isDark = useColorScheme() === 'dark';
  const [fontsLoaded, fontError] = useFonts({
    Manrope_400Regular,
    Manrope_500Medium,
    Manrope_600SemiBold,
  });
  const [dbReady, setDbReady] = useState(false);
  const [dbError, setDbError] = useState<string | null>(null);
  const [minSplashDone, setMinSplashDone] = useState(false);

  const initDatabase = React.useCallback(() => {
    setDbError(null);
    getDatabase()
      .then(() => setDbReady(true))
      .catch((err) => {
        setDbError(
          err instanceof Error
            ? err.message
            : 'Gagal membuka penyimpanan data perangkat.'
        );
      });
  }, []);

  useEffect(() => {
    initDatabase();
  }, [initDatabase]);

  useEffect(() => {
    const timer = setTimeout(() => setMinSplashDone(true), 700);
    return () => clearTimeout(timer);
  }, []);

  if (dbError) {
    const background = isDark ? '#0C0E0D' : '#F6F7F4';
    const textColor = isDark ? '#F7F9F7' : '#121413';
    const mutedColor = isDark ? '#A4ACA6' : '#555C57';
    return (
      <View style={[styles.loadingContainer, { backgroundColor: background }]}>
        <Text style={[styles.splashTitle, { color: textColor }]}>
          Gagal memuat data
        </Text>
        <Text
          style={[
            styles.splashSubtitle,
            { color: mutedColor, textAlign: 'center', paddingHorizontal: 24 },
          ]}
        >
          {dbError}
        </Text>
        <Pressable
          accessibilityRole="button"
          onPress={initDatabase}
          style={styles.retryButton}
        >
          <Text style={styles.retryButtonText}>Coba lagi</Text>
        </Pressable>
      </View>
    );
  }

  const appReady = (fontsLoaded || fontError) && dbReady;

  if (!appReady || !minSplashDone) {
    return <AppSplash />;
  }

  return (
    <SafeAreaProvider>
      <ThemeProvider>
        <LockProvider>
          <AppEntranceView>
            <RootNavigator />
          </AppEntranceView>
        </LockProvider>
      </ThemeProvider>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  loadingContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  splashLogo: {
    width: 84,
    height: 84,
    borderRadius: 26,
    backgroundColor: '#C5F02E',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 10,
  },
  splashLogoMark: {
    fontSize: 44,
    fontWeight: '700',
    color: '#121413',
    lineHeight: 50,
  },
  splashTitle: {
    fontSize: 26,
    fontWeight: '700',
    letterSpacing: -0.5,
  },
  splashSubtitle: {
    fontSize: 14,
    fontWeight: '500',
  },
  splashSpinner: {
    marginTop: 14,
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
