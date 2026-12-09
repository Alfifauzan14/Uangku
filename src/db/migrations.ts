import type { SQLiteDatabase } from 'expo-sqlite';

export const DATABASE_VERSION = 3;

const V2_TABLES_AND_INDEXES_DDL = `
CREATE TABLE IF NOT EXISTS savings_goals (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL CHECK (length(trim(name)) BETWEEN 1 AND 60),
    target_amount INTEGER NOT NULL CHECK (target_amount > 0),
    current_amount INTEGER NOT NULL DEFAULT 0 CHECK (current_amount >= 0),
    color_key TEXT NOT NULL DEFAULT 'teal' CHECK (
        color_key IN ('amber', 'cobalt', 'teal', 'terracotta', 'plum', 'violet', 'green')
    ),
    icon_name TEXT NOT NULL DEFAULT 'target' CHECK (length(trim(icon_name)) BETWEEN 1 AND 40),
    default_affect_balance INTEGER NOT NULL DEFAULT 1 CHECK (default_affect_balance IN (0, 1)),
    deadline TEXT CHECK (
        deadline IS NULL
        OR (
            length(deadline) = 10
            AND deadline GLOB '[0-9][0-9][0-9][0-9]-[0-1][0-9]-[0-3][0-9]'
        )
    ),
    created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ', 'now')),
    updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ', 'now'))
);

CREATE TABLE IF NOT EXISTS savings_entries (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    goal_id INTEGER NOT NULL,
    action TEXT NOT NULL CHECK (action IN ('deposit', 'withdraw')),
    amount INTEGER NOT NULL CHECK (amount > 0),
    affect_main_balance INTEGER NOT NULL DEFAULT 1 CHECK (affect_main_balance IN (0, 1)),
    entry_date TEXT NOT NULL CHECK (
        length(entry_date) = 10
        AND entry_date GLOB '[0-9][0-9][0-9][0-9]-[0-1][0-9]-[0-3][0-9]'
    ),
    note TEXT NOT NULL DEFAULT '' CHECK (length(note) <= 200),
    created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ', 'now')),
    FOREIGN KEY (goal_id) REFERENCES savings_goals(id) ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE TABLE IF NOT EXISTS recurring_transactions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    title TEXT NOT NULL CHECK (length(trim(title)) BETWEEN 1 AND 60),
    type TEXT NOT NULL CHECK (type IN ('income', 'expense')),
    amount INTEGER NOT NULL CHECK (amount > 0),
    category_id INTEGER NOT NULL,
    frequency TEXT NOT NULL CHECK (frequency IN ('daily', 'weekly', 'monthly', 'yearly')),
    start_date TEXT NOT NULL CHECK (
        length(start_date) = 10
        AND start_date GLOB '[0-9][0-9][0-9][0-9]-[0-1][0-9]-[0-3][0-9]'
    ),
    next_due_date TEXT NOT NULL CHECK (
        length(next_due_date) = 10
        AND next_due_date GLOB '[0-9][0-9][0-9][0-9]-[0-1][0-9]-[0-3][0-9]'
    ),
    note TEXT NOT NULL DEFAULT '' CHECK (length(note) <= 200),
    is_active INTEGER NOT NULL DEFAULT 1 CHECK (is_active IN (0, 1)),
    last_confirmed_date TEXT CHECK (
        last_confirmed_date IS NULL
        OR (
            length(last_confirmed_date) = 10
            AND last_confirmed_date GLOB '[0-9][0-9][0-9][0-9]-[0-1][0-9]-[0-3][0-9]'
        )
    ),
    created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ', 'now')),
    updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ', 'now')),
    FOREIGN KEY (category_id) REFERENCES categories(id) ON DELETE RESTRICT ON UPDATE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_savings_entries_goal_date
    ON savings_entries(goal_id, entry_date DESC);

CREATE INDEX IF NOT EXISTS idx_recurring_active_due
    ON recurring_transactions(is_active, next_due_date);
`;

const V3_PERF_INDEXES_DDL = `
CREATE INDEX IF NOT EXISTS idx_transactions_month_date
    ON transactions(substr(transaction_date, 1, 7), transaction_date DESC, id DESC);

CREATE INDEX IF NOT EXISTS idx_transactions_type_month
    ON transactions(type, substr(transaction_date, 1, 7), category_id);

CREATE INDEX IF NOT EXISTS idx_recurring_category_id
    ON recurring_transactions(category_id);
`;

export const INITIAL_SCHEMA_DDL = `
PRAGMA journal_mode = WAL;
PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS categories (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL CHECK (length(trim(name)) BETWEEN 1 AND 40),
    type TEXT NOT NULL CHECK (type IN ('income', 'expense')),
    color_key TEXT NOT NULL DEFAULT 'cobalt' CHECK (
        color_key IN ('amber', 'cobalt', 'teal', 'terracotta', 'plum', 'violet', 'green')
    ),
    icon_name TEXT NOT NULL DEFAULT 'tag' CHECK (length(trim(icon_name)) BETWEEN 1 AND 40),
    is_default INTEGER NOT NULL DEFAULT 0 CHECK (is_default IN (0, 1)),
    created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ', 'now')),
    UNIQUE (name COLLATE NOCASE, type)
);

CREATE TABLE IF NOT EXISTS transactions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    type TEXT NOT NULL CHECK (type IN ('income', 'expense')),
    amount INTEGER NOT NULL CHECK (amount > 0),
    category_id INTEGER NOT NULL,
    transaction_date TEXT NOT NULL CHECK (
        length(transaction_date) = 10
        AND transaction_date GLOB '[0-9][0-9][0-9][0-9]-[0-1][0-9]-[0-3][0-9]'
    ),
    note TEXT NOT NULL DEFAULT '' CHECK (length(note) <= 200),
    created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ', 'now')),
    updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ', 'now')),
    FOREIGN KEY (category_id) REFERENCES categories(id) ON DELETE RESTRICT ON UPDATE CASCADE
);

CREATE TABLE IF NOT EXISTS budgets (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    category_id INTEGER NOT NULL,
    month_year TEXT NOT NULL CHECK (
        length(month_year) = 7
        AND month_year GLOB '[0-9][0-9][0-9][0-9]-[0-1][0-9]'
    ),
    limit_amount INTEGER NOT NULL CHECK (limit_amount > 0),
    created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ', 'now')),
    updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ', 'now')),
    UNIQUE (category_id, month_year),
    FOREIGN KEY (category_id) REFERENCES categories(id) ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE TABLE IF NOT EXISTS app_settings (
    key TEXT PRIMARY KEY CHECK (length(trim(key)) BETWEEN 1 AND 50),
    value TEXT NOT NULL,
    updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ', 'now'))
);

CREATE INDEX IF NOT EXISTS idx_transactions_date_id
    ON transactions(transaction_date DESC, id DESC);

CREATE INDEX IF NOT EXISTS idx_transactions_category_id
    ON transactions(category_id);

CREATE INDEX IF NOT EXISTS idx_transactions_type_date
    ON transactions(type, transaction_date);

CREATE INDEX IF NOT EXISTS idx_budgets_month_year
    ON budgets(month_year, category_id);

${V2_TABLES_AND_INDEXES_DDL}
${V3_PERF_INDEXES_DDL}

INSERT OR IGNORE INTO app_settings (key, value) VALUES
    ('theme_mode', 'system'),
    ('currency_code', 'IDR');
`;

const V1_TO_V2_MIGRATION_DDL = `
DROP TRIGGER IF EXISTS trg_prevent_delete_default_category;

PRAGMA foreign_keys = OFF;
DELETE FROM budgets;
DELETE FROM transactions;
DELETE FROM categories;
PRAGMA foreign_keys = ON;

${V2_TABLES_AND_INDEXES_DDL}
`;

export async function migrateDbIfNeeded(db: SQLiteDatabase): Promise<void> {
  await db.execAsync('PRAGMA foreign_keys = ON;');
  const row = await db.getFirstAsync<{ user_version: number }>('PRAGMA user_version');
  const currentVersion = row?.user_version ?? 0;

  if (currentVersion < 1) {
    await db.execAsync(INITIAL_SCHEMA_DDL);
    await db.execAsync(`PRAGMA user_version = ${DATABASE_VERSION};`);
  } else {
    if (currentVersion < 2) {
      await db.execAsync(V1_TO_V2_MIGRATION_DDL);
    }
    if (currentVersion < 3) {
      await db.execAsync(V3_PERF_INDEXES_DDL);
    }
    if (currentVersion < DATABASE_VERSION) {
      await db.execAsync(`PRAGMA user_version = ${DATABASE_VERSION};`);
    }
  }
}
