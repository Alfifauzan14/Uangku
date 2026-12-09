import { Platform } from 'react-native';
import * as SecureStore from 'expo-secure-store';
import * as LocalAuthentication from 'expo-local-authentication';

const LEGACY_PIN_KEY = 'uangku_pin_code';
const PIN_HASH_KEY = 'uangku_pin_hash_v2';
const PIN_SALT_KEY = 'uangku_pin_salt_v2';
const PIN_LENGTH_KEY = 'uangku_pin_length_v2';
const RECOVERY_HASH_KEY = 'uangku_recovery_hash_v2';
const RECOVERY_SALT_KEY = 'uangku_recovery_salt_v2';
const LOCKOUT_KEY = 'uangku_pin_lockout_v2';
const BIOMETRIC_KEY = 'uangku_biometric_enabled';

const PIN_LENGTH = 6;
const RECOVERY_LENGTH = 8;
const MAX_FAILED_ATTEMPTS = 5;
const LOCKOUT_DURATION_MS = 60_000;
const RECOVERY_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

const memoryStore: Record<string, string> = {};

async function secureGet(key: string): Promise<string | null> {
  if (Platform.OS === 'web') {
    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        return window.localStorage.getItem(key);
      }
    } catch {}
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
    } catch {}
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
    } catch {}
    delete memoryStore[key];
    return;
  }
  try {
    await SecureStore.deleteItemAsync(key);
  } catch {}
}

/* -------------------------------------------------------------------------- */
/* Pure-JS SHA-256 (expo-crypto is not a dependency of this project)          */
/* -------------------------------------------------------------------------- */

const SHA256_K = [
  0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1,
  0x923f82a4, 0xab1c5ed5, 0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3,
  0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174, 0xe49b69c1, 0xefbe4786,
  0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
  0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147,
  0x06ca6351, 0x14292967, 0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13,
  0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85, 0xa2bfe8a1, 0xa81a664b,
  0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
  0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a,
  0x5b9cca4f, 0x682e6ff3, 0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208,
  0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2,
];

function utf8Encode(input: string): number[] {
  const bytes: number[] = [];
  for (let i = 0; i < input.length; i += 1) {
    let code = input.charCodeAt(i);
    if (code < 0x80) {
      bytes.push(code);
    } else if (code < 0x800) {
      bytes.push(0xc0 | (code >> 6), 0x80 | (code & 0x3f));
    } else if (code < 0xd800 || code >= 0xe000) {
      bytes.push(
        0xe0 | (code >> 12),
        0x80 | ((code >> 6) & 0x3f),
        0x80 | (code & 0x3f)
      );
    } else {
      i += 1;
      const next = input.charCodeAt(i);
      const codePoint =
        0x10000 + ((code & 0x3ff) << 10) + (next & 0x3ff);
      bytes.push(
        0xf0 | (codePoint >> 18),
        0x80 | ((codePoint >> 12) & 0x3f),
        0x80 | ((codePoint >> 6) & 0x3f),
        0x80 | (codePoint & 0x3f)
      );
    }
  }
  return bytes;
}

function rotateRight(value: number, shift: number): number {
  return (value >>> shift) | (value << (32 - shift));
}

function sha256Hex(input: string): string {
  const bytes = utf8Encode(input);
  const bitLength = bytes.length * 8;

  bytes.push(0x80);
  while (bytes.length % 64 !== 56) {
    bytes.push(0);
  }

  const high = Math.floor(bitLength / 0x100000000);
  const low = bitLength >>> 0;
  bytes.push(
    (high >>> 24) & 0xff,
    (high >>> 16) & 0xff,
    (high >>> 8) & 0xff,
    high & 0xff,
    (low >>> 24) & 0xff,
    (low >>> 16) & 0xff,
    (low >>> 8) & 0xff,
    low & 0xff
  );

  let h0 = 0x6a09e667;
  let h1 = 0xbb67ae85;
  let h2 = 0x3c6ef372;
  let h3 = 0xa54ff53a;
  let h4 = 0x510e527f;
  let h5 = 0x9b05688c;
  let h6 = 0x1f83d9ab;
  let h7 = 0x5be0cd19;

  const words = new Uint32Array(64);

  for (let offset = 0; offset < bytes.length; offset += 64) {
    for (let i = 0; i < 16; i += 1) {
      const base = offset + i * 4;
      words[i] =
        (bytes[base] << 24) |
        (bytes[base + 1] << 16) |
        (bytes[base + 2] << 8) |
        bytes[base + 3];
    }

    for (let i = 16; i < 64; i += 1) {
      const w15 = words[i - 15];
      const w2 = words[i - 2];
      const s0 = rotateRight(w15, 7) ^ rotateRight(w15, 18) ^ (w15 >>> 3);
      const s1 = rotateRight(w2, 17) ^ rotateRight(w2, 19) ^ (w2 >>> 10);
      words[i] = (words[i - 16] + s0 + words[i - 7] + s1) >>> 0;
    }

    let a = h0;
    let b = h1;
    let c = h2;
    let d = h3;
    let e = h4;
    let f = h5;
    let g = h6;
    let h = h7;

    for (let i = 0; i < 64; i += 1) {
      const s1 = rotateRight(e, 6) ^ rotateRight(e, 11) ^ rotateRight(e, 25);
      const ch = (e & f) ^ (~e & g);
      const temp1 = (h + s1 + ch + SHA256_K[i] + words[i]) >>> 0;
      const s0 = rotateRight(a, 2) ^ rotateRight(a, 13) ^ rotateRight(a, 22);
      const maj = (a & b) ^ (a & c) ^ (b & c);
      const temp2 = (s0 + maj) >>> 0;

      h = g;
      g = f;
      f = e;
      e = (d + temp1) >>> 0;
      d = c;
      c = b;
      b = a;
      a = (temp1 + temp2) >>> 0;
    }

    h0 = (h0 + a) >>> 0;
    h1 = (h1 + b) >>> 0;
    h2 = (h2 + c) >>> 0;
    h3 = (h3 + d) >>> 0;
    h4 = (h4 + e) >>> 0;
    h5 = (h5 + f) >>> 0;
    h6 = (h6 + g) >>> 0;
    h7 = (h7 + h) >>> 0;
  }

  return [h0, h1, h2, h3, h4, h5, h6, h7]
    .map((value) => value.toString(16).padStart(8, '0'))
    .join('');
}

/* -------------------------------------------------------------------------- */
/* Hashing helpers                                                            */
/* -------------------------------------------------------------------------- */

function randomBytes(byteLength: number): Uint8Array {
  const bytes = new Uint8Array(byteLength);
  const cryptoObject =
    typeof globalThis !== 'undefined'
      ? (globalThis.crypto as Crypto | undefined)
      : undefined;

  if (cryptoObject?.getRandomValues) {
    cryptoObject.getRandomValues(bytes);
  } else {
    for (let i = 0; i < byteLength; i += 1) {
      bytes[i] = Math.floor(Math.random() * 256);
    }
  }

  return bytes;
}

function randomHex(byteLength: number): string {
  return Array.from(randomBytes(byteLength))
    .map((byte) => byte.toString(16).padStart(2, '0'))
    .join('');
}

function hashSecret(secret: string, salt: string): string {
  return sha256Hex(`${salt}:${secret}`);
}

function safeEqual(left: string, right: string): boolean {
  if (left.length !== right.length) return false;
  let diff = 0;
  for (let i = 0; i < left.length; i += 1) {
    diff |= left.charCodeAt(i) ^ right.charCodeAt(i);
  }
  return diff === 0;
}

export function normalizeRecoveryCode(code: string): string {
  return code.toUpperCase().replace(/[^A-Z0-9]/g, '');
}

export function formatRecoveryCode(code: string): string {
  const normalized = normalizeRecoveryCode(code).slice(0, RECOVERY_LENGTH);
  if (normalized.length <= 4) return normalized;
  return `${normalized.slice(0, 4)}-${normalized.slice(4)}`;
}

function generateRecoveryCode(): string {
  const bytes = randomBytes(RECOVERY_LENGTH);
  const raw = Array.from(bytes)
    .map((byte) => RECOVERY_ALPHABET[byte % RECOVERY_ALPHABET.length])
    .join('');
  return formatRecoveryCode(raw);
}

export interface PinLockoutState {
  failedAttempts: number;
  lockedUntil: number;
}

async function readLockoutState(): Promise<PinLockoutState> {
  const raw = await secureGet(LOCKOUT_KEY);
  if (!raw) return { failedAttempts: 0, lockedUntil: 0 };
  try {
    const parsed = JSON.parse(raw) as Partial<PinLockoutState>;
    return {
      failedAttempts:
        typeof parsed.failedAttempts === 'number' ? parsed.failedAttempts : 0,
      lockedUntil:
        typeof parsed.lockedUntil === 'number' ? parsed.lockedUntil : 0,
    };
  } catch {
    return { failedAttempts: 0, lockedUntil: 0 };
  }
}

async function writeLockoutState(state: PinLockoutState): Promise<void> {
  await secureSet(LOCKOUT_KEY, JSON.stringify(state));
}

export async function getRemainingLockoutMs(): Promise<number> {
  const state = await readLockoutState();
  if (!state.lockedUntil) return 0;
  const remaining = state.lockedUntil - Date.now();
  if (remaining <= 0) {
    await secureDelete(LOCKOUT_KEY);
    return 0;
  }
  return remaining;
}

export async function registerFailedPinAttempt(): Promise<PinLockoutState> {
  const state = await readLockoutState();
  const failedAttempts = state.failedAttempts + 1;

  if (failedAttempts >= MAX_FAILED_ATTEMPTS) {
    const next: PinLockoutState = {
      failedAttempts: 0,
      lockedUntil: Date.now() + LOCKOUT_DURATION_MS,
    };
    await writeLockoutState(next);
    return next;
  }

  const next: PinLockoutState = { failedAttempts, lockedUntil: 0 };
  await writeLockoutState(next);
  return next;
}

export async function clearPinLockout(): Promise<void> {
  await secureDelete(LOCKOUT_KEY);
}

export async function getFailedAttempts(): Promise<number> {
  const state = await readLockoutState();
  return state.failedAttempts;
}

/* -------------------------------------------------------------------------- */
/* Public PIN / recovery API                                                  */
/* -------------------------------------------------------------------------- */

export async function hasStoredPin(): Promise<boolean> {
  const hash = await secureGet(PIN_HASH_KEY);
  return Boolean(hash);
}

/**
 * Migrates the old plaintext PIN (v1) to a salted hash so existing users keep
 * their lock. The generated recovery code is not surfaced here; users can
 * rotate their PIN in Settings to receive a fresh recovery code.
 */
export async function migrateLegacyPin(): Promise<void> {
  const legacy = await secureGet(LEGACY_PIN_KEY);
  if (!legacy) return;
  const alreadyMigrated = await hasStoredPin();
  if (!alreadyMigrated && /^\d{4,6}$/.test(legacy)) {
    await storePinHash(legacy, legacy.length);
  }
  await secureDelete(LEGACY_PIN_KEY);
}

async function storePinHash(pin: string, length: number): Promise<string> {
  const pinSalt = randomHex(16);
  const pinHash = hashSecret(pin, pinSalt);

  const recoveryCode = generateRecoveryCode();
  const recoverySalt = randomHex(16);
  const recoveryHash = hashSecret(
    normalizeRecoveryCode(recoveryCode),
    recoverySalt
  );

  await secureSet(PIN_SALT_KEY, pinSalt);
  await secureSet(PIN_HASH_KEY, pinHash);
  await secureSet(PIN_LENGTH_KEY, String(length));
  await secureSet(RECOVERY_SALT_KEY, recoverySalt);
  await secureSet(RECOVERY_HASH_KEY, recoveryHash);
  await clearPinLockout();

  return recoveryCode;
}

export async function setStoredPin(pin: string): Promise<string> {
  if (!new RegExp(`^\\d{${PIN_LENGTH}}$`).test(pin)) {
    throw new Error('Kode PIN harus terdiri dari 6 angka.');
  }
  return storePinHash(pin, PIN_LENGTH);
}

export async function getStoredPinLength(): Promise<number> {
  const raw = await secureGet(PIN_LENGTH_KEY);
  const parsed = raw ? Number.parseInt(raw, 10) : NaN;
  return parsed === 4 || parsed === 6 ? parsed : PIN_LENGTH;
}

export async function verifyStoredPin(pin: string): Promise<boolean> {
  const [salt, hash] = await Promise.all([
    secureGet(PIN_SALT_KEY),
    secureGet(PIN_HASH_KEY),
  ]);
  if (!salt || !hash) return false;
  return safeEqual(hashSecret(pin, salt), hash);
}

export async function verifyRecoveryCode(code: string): Promise<boolean> {
  const normalized = normalizeRecoveryCode(code);
  if (normalized.length !== RECOVERY_LENGTH) return false;

  const [salt, hash] = await Promise.all([
    secureGet(RECOVERY_SALT_KEY),
    secureGet(RECOVERY_HASH_KEY),
  ]);
  if (!salt || !hash) return false;

  return safeEqual(hashSecret(normalized, salt), hash);
}

export async function deleteStoredPin(): Promise<void> {
  await Promise.all([
    secureDelete(PIN_HASH_KEY),
    secureDelete(PIN_SALT_KEY),
    secureDelete(PIN_LENGTH_KEY),
    secureDelete(RECOVERY_HASH_KEY),
    secureDelete(RECOVERY_SALT_KEY),
    secureDelete(LOCKOUT_KEY),
    secureDelete(LEGACY_PIN_KEY),
    secureDelete(BIOMETRIC_KEY),
  ]);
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

export { PIN_LENGTH, MAX_FAILED_ATTEMPTS, LOCKOUT_DURATION_MS };
