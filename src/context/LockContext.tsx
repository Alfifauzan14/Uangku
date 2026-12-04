import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import {
  authenticateWithBiometric,
  deleteStoredPin,
  getBiometricEnabled,
  getStoredPin,
  isBiometricSupported as checkBiometricSupported,
  setBiometricEnabled,
  setStoredPin,
} from '../utils/pinSecurity';

interface LockContextValue {
  isPinSet: boolean;
  isLocked: boolean;
  isBiometricSupported: boolean;
  isBiometricEnabled: boolean;
  loading: boolean;
  unlockWithPin: (pin: string) => Promise<boolean>;
  unlockWithBiometric: () => Promise<boolean>;
  setupPin: (newPin: string) => Promise<void>;
  changePin: (oldPin: string, newPin: string) => Promise<boolean>;
  disablePin: (currentPin: string) => Promise<boolean>;
  toggleBiometric: (enabled: boolean) => Promise<void>;
  lockApp: () => void;
}

const LockContext = createContext<LockContextValue | undefined>(undefined);

export function LockProvider({ children }: { children: React.ReactNode }) {
  const [isPinSet, setIsPinSet] = useState<boolean>(false);
  const [isLocked, setIsLocked] = useState<boolean>(false);
  const [isBiometricSupported, setIsBiometricSupported] = useState<boolean>(false);
  const [isBiometricEnabled, setIsBiometricEnabled] = useState<boolean>(false);
  const [loading, setLoading] = useState<boolean>(true);

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const pin = await getStoredPin();
        const hasPin = Boolean(pin);
        const bioSupport = await checkBiometricSupported();
        const bioEnabled = hasPin && bioSupport ? await getBiometricEnabled() : false;

        if (mounted) {
          setIsPinSet(hasPin);
          setIsLocked(hasPin);
          setIsBiometricSupported(bioSupport);
          setIsBiometricEnabled(bioEnabled);
          setLoading(false);
        }
      } catch {
        if (mounted) setLoading(false);
      }
    })();
    return () => {
      mounted = false;
    };
  }, []);

  const unlockWithPin = async (inputPin: string): Promise<boolean> => {
    const savedPin = await getStoredPin();
    if (!savedPin) {
      if (isPinSet) return false;
      setIsLocked(false);
      return true;
    }
    if (inputPin === savedPin) {
      setIsLocked(false);
      return true;
    }
    return false;
  };

  const unlockWithBiometric = async (): Promise<boolean> => {
    if (!isBiometricEnabled) return false;
    const success = await authenticateWithBiometric();
    if (success) {
      setIsLocked(false);
      return true;
    }
    return false;
  };

  const setupPin = async (newPin: string): Promise<void> => {
    if (!/^\d{4,6}$/.test(newPin)) {
      throw new Error('Kode PIN harus terdiri dari 4 sampai 6 angka.');
    }
    await setStoredPin(newPin);
    setIsPinSet(true);
    setIsLocked(false);
  };

  const changePin = async (oldPin: string, newPin: string): Promise<boolean> => {
    const current = await getStoredPin();
    if (!current && isPinSet) {
      return false;
    }
    if (current && current !== oldPin) {
      return false;
    }
    await setupPin(newPin);
    return true;
  };

  const disablePin = async (currentPin: string): Promise<boolean> => {
    const savedPin = await getStoredPin();
    if (!savedPin && isPinSet) {
      return false;
    }
    if (savedPin && savedPin !== currentPin) {
      return false;
    }
    await deleteStoredPin();
    setIsPinSet(false);
    setIsLocked(false);
    setIsBiometricEnabled(false);
    return true;
  };

  const toggleBiometric = async (enabled: boolean): Promise<void> => {
    if (enabled) {
      const auth = await authenticateWithBiometric();
      if (!auth) {
        throw new Error('Verifikasi biometrik gagal.');
      }
    }
    await setBiometricEnabled(enabled);
    setIsBiometricEnabled(enabled);
  };

  const lockApp = () => {
    if (isPinSet) {
      setIsLocked(true);
    }
  };

  const value = useMemo<LockContextValue>(
    () => ({
      isPinSet,
      isLocked,
      isBiometricSupported,
      isBiometricEnabled,
      loading,
      unlockWithPin,
      unlockWithBiometric,
      setupPin,
      changePin,
      disablePin,
      toggleBiometric,
      lockApp,
    }),
    [isPinSet, isLocked, isBiometricSupported, isBiometricEnabled, loading]
  );

  return <LockContext.Provider value={value}>{children}</LockContext.Provider>;
}

export function useAppLock(): LockContextValue {
  const ctx = useContext(LockContext);
  if (!ctx) {
    throw new Error('useAppLock harus dipanggil di dalam LockProvider.');
  }
  return ctx;
}
