import { Platform } from 'react-native';
import type * as SQLiteTypes from 'expo-sqlite';
import { migrateDbIfNeeded } from './migrations';
import type { SQLiteCompatibleDatabase } from './webAdapter';

const DB_NAME = 'uangku.db';

let dbPromise: Promise<SQLiteCompatibleDatabase> | null = null;

export function getDatabase(): Promise<SQLiteCompatibleDatabase> {
  if (!dbPromise) {
    dbPromise = (async () => {
      if (Platform.OS === 'web') {
        // eslint-disable-next-line @typescript-eslint/no-require-imports
        const { createWebSQLiteDatabase } = require('./webAdapter') as typeof import('./webAdapter');
        const webDb = createWebSQLiteDatabase();
        await migrateDbIfNeeded(
          webDb as unknown as SQLiteTypes.SQLiteDatabase
        );
        return webDb;
      }
      // eslint-disable-next-line @typescript-eslint/no-require-imports
      const SQLite = require('expo-sqlite') as typeof SQLiteTypes;
      const nativeDb = await SQLite.openDatabaseAsync(DB_NAME);
      await migrateDbIfNeeded(nativeDb);
      return nativeDb as unknown as SQLiteCompatibleDatabase;
    })();
  }
  return dbPromise;
}
