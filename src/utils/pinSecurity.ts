import { Platform } from 'react-native';
import * as SecureStore from 'expo-secure-store';
import * as LocalAuthentication from 'expo-local-authentication';

const PIN_KEY = 'uangku_pin_code';
const BIOMETRIC_KEY = 'uangku_biometric_enabled';

const memoryStore: Record<string, string> = {};

async function secureGet(key: string): Promise<string | null> {
  if (Platform.OS === 'web') {
    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        return window.localStorage.getItem(key);
      }
    } catch {
    }
    return memoryStore[key] ?? null;
  }
  try {
    return await SecureStore.getItemAsync(key);
  } catch {
    return null;
  }
}

async function secureSet(key: string, value: string): Promise<void> {
  if (Platform.OS === 'web') {
    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        window.localStorage.setItem(key, value);
      }
    } catch {
    }
    memoryStore[key] = value;
    return;
  }
  await SecureStore.setItemAsync(key, value);
}

async function secureDelete(key: string): Promise<void> {
  if (Platform.OS === 'web') {
    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        window.localStorage.removeItem(key);
      }
    } catch {
    }
    delete memoryStore[key];
    return;
  }
  try {
    await SecureStore.deleteItemAsync(key);
  } catch {
  }
}

export async function getStoredPin(): Promise<string | null> {
  return secureGet(PIN_KEY);
}

export async function setStoredPin(pin: string): Promise<void> {
  await secureSet(PIN_KEY, pin);
}

export async function deleteStoredPin(): Promise<void> {
  await secureDelete(PIN_KEY);
  await secureDelete(BIOMETRIC_KEY);
}

export async function isBiometricSupported(): Promise<boolean> {
  if (Platform.OS === 'web') {
    return false;
  }
  try {
    const hasHardware = await LocalAuthentication.hasHardwareAsync();
    const isEnrolled = await LocalAuthentication.isEnrolledAsync();
    return hasHardware && isEnrolled;
  } catch {
    return false;
  }
}

export async function getBiometricEnabled(): Promise<boolean> {
  const val = await secureGet(BIOMETRIC_KEY);
  return val === '1';
}

export async function setBiometricEnabled(enabled: boolean): Promise<void> {
  await secureSet(BIOMETRIC_KEY, enabled ? '1' : '0');
}

export async function authenticateWithBiometric(): Promise<boolean> {
  if (Platform.OS === 'web') {
    return false;
  }
  try {
    const res = await LocalAuthentication.authenticateAsync({
      promptMessage: 'Buka kunci Uangku',
      fallbackLabel: 'Gunakan PIN',
      cancelLabel: 'Batal',
    });
    return res.success;
  } catch {
    return false;
  }
}
