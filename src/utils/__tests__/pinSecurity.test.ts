import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  clearPinLockout,
  deleteStoredPin,
  getFailedAttempts,
  getRemainingLockoutMs,
  hasStoredPin,
  MAX_FAILED_ATTEMPTS,
  migrateLegacyPin,
  registerFailedPinAttempt,
  setStoredPin,
  verifyRecoveryCode,
  verifyStoredPin,
} from '../pinSecurity';

const store = vi.hoisted(() => new Map<string, string>());

vi.mock('react-native', () => ({
  Platform: { OS: 'android' },
}));

vi.mock('expo-secure-store', () => ({
  getItemAsync: vi.fn(async (key: string) => store.get(key) ?? null),
  setItemAsync: vi.fn(async (key: string, value: string) => {
    store.set(key, value);
  }),
  deleteItemAsync: vi.fn(async (key: string) => {
    store.delete(key);
  }),
}));

vi.mock('expo-local-authentication', () => ({
  hasHardwareAsync: vi.fn(async () => false),
  isEnrolledAsync: vi.fn(async () => false),
  authenticateAsync: vi.fn(async () => ({ success: false })),
}));

describe('pinSecurity', () => {
  beforeEach(() => {
    store.clear();
  });

  it('hashes PIN with salt, verifies valid/invalid PIN, and validates recovery code', async () => {
    expect(await hasStoredPin()).toBe(false);

    const recoveryCode = await setStoredPin('123456');
    expect(recoveryCode).toMatch(/^[A-Z2-9]{4}-[A-Z2-9]{4}$/);
    expect(await hasStoredPin()).toBe(true);

    const storedValues = Array.from(store.values());
    expect(storedValues).not.toContain('123456');

    expect(await verifyStoredPin('123456')).toBe(true);
    expect(await verifyStoredPin('000000')).toBe(false);

    expect(await verifyRecoveryCode(recoveryCode)).toBe(true);
    expect(
      await verifyRecoveryCode(recoveryCode.replace('-', '').toLowerCase())
    ).toBe(true);
    expect(await verifyRecoveryCode('XXXX-YYYY')).toBe(false);
  });

  it('rejects non-6-digit PINs', async () => {
    await expect(setStoredPin('1234')).rejects.toThrow(
      'Kode PIN harus terdiri dari 6 angka.'
    );
    await expect(setStoredPin('abcdef')).rejects.toThrow();
  });

  it('enforces lockout after MAX_FAILED_ATTEMPTS and clears on reset', async () => {
    for (let i = 1; i < MAX_FAILED_ATTEMPTS; i++) {
      const state = await registerFailedPinAttempt();
      expect(state.failedAttempts).toBe(i);
      expect(state.lockedUntil).toBe(0);
    }

    expect(await getFailedAttempts()).toBe(MAX_FAILED_ATTEMPTS - 1);

    const lockedState = await registerFailedPinAttempt();
    expect(lockedState.lockedUntil).toBeGreaterThan(Date.now());
    expect(await getRemainingLockoutMs()).toBeGreaterThan(0);

    await clearPinLockout();
    expect(await getRemainingLockoutMs()).toBe(0);
    expect(await getFailedAttempts()).toBe(0);
  });

  it('migrates legacy plaintext PIN and removes all keys on delete', async () => {
    store.set('uangku_pin_code', '654321');
    await migrateLegacyPin();

    expect(store.has('uangku_pin_code')).toBe(false);
    expect(await hasStoredPin()).toBe(true);
    expect(await verifyStoredPin('654321')).toBe(true);

    await deleteStoredPin();
    expect(await hasStoredPin()).toBe(false);
    expect(await verifyStoredPin('654321')).toBe(false);
  });

  it('uses CSPRNG (crypto.getRandomValues) for salts and recovery code when available', async () => {
    const spy = vi.spyOn(globalThis.crypto, 'getRandomValues');
    try {
      await setStoredPin('987654');
      expect(spy).toHaveBeenCalledTimes(3); // pinSalt, recoveryCode, recoverySalt
    } finally {
      spy.mockRestore();
    }
  });
});
