import React, { useEffect, useState } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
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

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts({
    Manrope_400Regular,
    Manrope_500Medium,
    Manrope_600SemiBold,
  });
  const [dbReady, setDbReady] = useState(false);

  useEffect(() => {
    getDatabase()
      .then(() => setDbReady(true))
      .catch(() => setDbReady(true));
  }, []);

  if ((!fontsLoaded && !fontError) || !dbReady) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#4A7C10" />
      </View>
    );
  }

  return (
    <SafeAreaProvider>
      <ThemeProvider>
        <LockProvider>
          <RootNavigator />
        </LockProvider>
      </ThemeProvider>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  loadingContainer: {
    flex: 1,
    backgroundColor: '#F6F7F4',
    alignItems: 'center',
    justifyContent: 'center',
  },
});
