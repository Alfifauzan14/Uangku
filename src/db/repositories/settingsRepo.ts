import { getDatabase } from '../client';
import type { ThemeMode } from '../../types/models';

export async function getSetting(key: string): Promise<string | null> {
  const db = await getDatabase();
  const row = await db.getFirstAsync<{ value: string }>(
    `SELECT value FROM app_settings WHERE key = ?`,
    [key]
  );
  return row?.value ?? null;
}

export async function setSetting(key: string, value: string): Promise<void> {
  const db = await getDatabase();
  await db.runAsync(
    `INSERT INTO app_settings (key, value, updated_at)
     VALUES (?, ?, strftime('%Y-%m-%dT%H:%M:%SZ', 'now'))
     ON CONFLICT(key)
     DO UPDATE SET
       value = excluded.value,
       updated_at = strftime('%Y-%m-%dT%H:%M:%SZ', 'now')`,
    [key, value]
  );
}

export async function getThemeModeSetting(): Promise<ThemeMode> {
  const value = await getSetting('theme_mode');
  if (value === 'light' || value === 'dark' || value === 'system') {
    return value;
  }
  return 'system';
}

export async function setThemeModeSetting(mode: ThemeMode): Promise<void> {
  await setSetting('theme_mode', mode);
}
