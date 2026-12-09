import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { AppState } from 'react-native';
import {
  isSystemDialogActive,
  runWithoutAutoLock,
} from '../utils/systemDialogGuard';
import {
  authenticateWithBiometric,
  clearPinLockout,
  deleteStoredPin,
  getBiometricEnabled,
  getRemainingLockoutMs,
  getStoredPinLength,
  hasStoredPin,
  isBiometricSupported as checkBiometricSupported,
  migrateLegacyPin,
  registerFailedPinAttempt,
  setBiometricEnabled,
  setStoredPin,
  verifyRecoveryCode,
  verifyStoredPin,
  MAX_FAILED_ATTEMPTS,
} from '../utils/pinSecurity';

export interface UnlockResult {
  success: boolean;
  message?: string;
}

interface LockContextValue {
  isPinSet: boolean;
  pinLength: number;
  isLocked: boolean;
  isBiometricSupported: boolean;
  isBiometricEnabled: boolean;
  loading: boolean;
  unlockWithPin: (pin: string) => Promise<UnlockResult>;
  unlockWithRecoveryCode: (code: string) => Promise<UnlockResult>;
  unlockWithBiometric: () => Promise<boolean>;
  setupPin: (newPin: string) => Promise<string>;
  changePin: (oldPin: string, newPin: string) => Promise<string | null>;
  disablePin: (currentPin: string) => Promise<boolean>;
  toggleBiometric: (enabled: boolean) => Promise<void>;
  lockApp: () => void;
}

const LockContext = createContext<LockContextValue | undefined>(undefined);

function formatRemaining(ms: number): string {
  const seconds = Math.max(1, Math.ceil(ms / 1000));
  return `${seconds} detik`;
}

export function LockProvider({ children }: { children: React.ReactNode }) {
  const [isPinSet, setIsPinSet] = useState<boolean>(false);
  const [pinLength, setPinLength] = useState<number>(6);
  const [isLocked, setIsLocked] = useState<boolean>(false);
  const [isBiometricSupported, setIsBiometricSupported] = useState<boolean>(false);
  const [isBiometricEnabled, setIsBiometricEnabled] = useState<boolean>(false);
  const [loading, setLoading] = useState<boolean>(true);
  const isPinSetRef = useRef<boolean>(false);
  const appStateRef = useRef<string>(AppState.currentState ?? 'active');
  const verifyingRef = useRef<boolean>(false);

  useEffect(() => {
    isPinSetRef.current = isPinSet;
  }, [isPinSet]);

  useEffect(() => {
    const subscription = AppState.addEventListener('change', (nextState) => {
      const prevState = appStateRef.current;
      appStateRef.current = nextState;

      if (
        prevState !== 'background' &&
        nextState === 'background' &&
        isPinSetRef.current &&
        !isSystemDialogActive()
      ) {
        setIsLocked(true);
      }
    });

    return () => {
      subscription.remove();
    };
  }, []);

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        await migrateLegacyPin();
        const hasPin = await hasStoredPin();
        const storedPinLength = hasPin ? await getStoredPinLength() : 6;
        const bioSupport = await checkBiometricSupported();
        const bioEnabled = hasPin && bioSupport ? await getBiometricEnabled() : false;

        if (mounted) {
          isPinSetRef.current = hasPin;
          setIsPinSet(hasPin);
          setPinLength(storedPinLength);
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

  const unlockWithPin = async (inputPin: string): Promise<UnlockResult> => {
    if (verifyingRef.current) {
      return { success: false };
    }
    verifyingRef.current = true;
    try {
      const remainingLockout = await getRemainingLockoutMs();
      if (remainingLockout > 0) {
        return {
          success: false,
          message: `Terlalu banyak percobaan. Coba lagi dalam ${formatRemaining(
            remainingLockout
          )}.`,
        };
      }

      const valid = await verifyStoredPin(inputPin);
      if (valid) {
        await clearPinLockout();
        setIsLocked(false);
        return { success: true };
      }

      const lockout = await registerFailedPinAttempt();
      if (lockout.lockedUntil > Date.now()) {
        return {
          success: false,
          message: `PIN salah. Kunci sementara aktif ${formatRemaining(
            lockout.lockedUntil - Date.now()
          )}.`,
        };
      }

      const remainingAttempts = Math.max(
        0,
        MAX_FAILED_ATTEMPTS - lockout.failedAttempts
      );
      return {
        success: false,
        message: `PIN salah. Sisa percobaan ${remainingAttempts}.`,
      };
    } finally {
      verifyingRef.current = false;
    }
  };

  const unlockWithRecoveryCode = async (code: string): Promise<UnlockResult> => {
    if (verifyingRef.current) {
      return { success: false };
    }
    verifyingRef.current = true;
    try {
      const remainingLockout = await getRemainingLockoutMs();
      if (remainingLockout > 0) {
        return {
          success: false,
          message: `Terlalu banyak percobaan. Coba lagi dalam ${formatRemaining(
            remainingLockout
          )}.`,
        };
      }

      const valid = await verifyRecoveryCode(code);
      if (!valid) {
        const lockout = await registerFailedPinAttempt();
        if (lockout.lockedUntil > Date.now()) {
          return {
            success: false,
            message: `Kode pemulihan salah. Kunci sementara aktif ${formatRemaining(
              lockout.lockedUntil - Date.now()
            )}.`,
          };
        }
        const remainingAttempts = Math.max(
          0,
          MAX_FAILED_ATTEMPTS - lockout.failedAttempts
        );
        return {
          success: false,
          message: `Kode pemulihan salah. Sisa percobaan ${remainingAttempts}.`,
        };
      }
      await clearPinLockout();
      setIsLocked(false);
      return { success: true };
    } finally {
      verifyingRef.current = false;
    }
  };

  const unlockWithBiometric = useCallback(async (): Promise<boolean> => {
    if (!isBiometricEnabled) return false;
    const success = await runWithoutAutoLock(() => authenticateWithBiometric());
    if (success) {
      await clearPinLockout();
      setIsLocked(false);
      return true;
    }
    return false;
  }, [isBiometricEnabled]);

  const setupPin = async (newPin: string): Promise<string> => {
    const recoveryCode = await setStoredPin(newPin);
    isPinSetRef.current = true;
    setIsPinSet(true);
    setPinLength(6);
    setIsLocked(false);
    return recoveryCode;
  };

  const changePin = async (
    oldPin: string,
    newPin: string
  ): Promise<string | null> => {
    const validOldPin = await verifyStoredPin(oldPin);
    if (!validOldPin) return null;
    const recoveryCode = await setStoredPin(newPin);
    isPinSetRef.current = true;
    setIsPinSet(true);
    setPinLength(6);
    setIsLocked(false);
    return recoveryCode;
  };

  const disablePin = async (currentPin: string): Promise<boolean> => {
    const validPin = await verifyStoredPin(currentPin);
    if (!validPin) return false;
    await deleteStoredPin();
    isPinSetRef.current = false;
    setIsPinSet(false);
    setPinLength(6);
    setIsLocked(false);
    setIsBiometricEnabled(false);
    return true;
  };

  const toggleBiometric = async (enabled: boolean): Promise<void> => {
    if (enabled) {
      const auth = await runWithoutAutoLock(() => authenticateWithBiometric());
      if (!auth) {
        throw new Error('Verifikasi biometrik gagal.');
      }
    }
    await setBiometricEnabled(enabled);
    setIsBiometricEnabled(enabled);
  };

  const lockApp = useCallback(() => {
    if (isPinSet) {
      setIsLocked(true);
    }
  }, [isPinSet]);

  const value = useMemo<LockContextValue>(
    () => ({
      isPinSet,
      pinLength,
      isLocked,
      isBiometricSupported,
      isBiometricEnabled,
      loading,
      unlockWithPin,
      unlockWithRecoveryCode,
      unlockWithBiometric,
      setupPin,
      changePin,
      disablePin,
      toggleBiometric,
      lockApp,
    }),
    [
      isPinSet,
      pinLength,
      isLocked,
      isBiometricSupported,
      isBiometricEnabled,
      loading,
      unlockWithBiometric,
      lockApp,
    ]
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
