import type {
  Category,
  CategoryColorKey,
  RecurringFrequency,
  RecurringTransaction,
  SavingsAction,
  SavingsEntry,
  SavingsGoal,
  Transaction,
  TransactionType,
} from '../types/models';

interface BudgetRow {
  id: number;
  category_id: number;
  month_year: string;
  limit_amount: number;
  created_at: string;
  updated_at: string;
}

interface WebStoreData {
  user_version: number;
  nextCategoryId: number;
  nextTransactionId: number;
  nextBudgetId: number;
  nextSavingsGoalId: number;
  nextSavingsEntryId: number;
  nextRecurringId: number;
  categories: Category[];
  transactions: Transaction[];
  budgets: BudgetRow[];
  savings_goals: SavingsGoal[];
  savings_entries: SavingsEntry[];
  recurring_transactions: RecurringTransaction[];
  app_settings: Record<string, { value: string; updated_at: string }>;
}

const STORAGE_KEY = 'uangku_sqlite_web_v1';

function createEmptyStore(): WebStoreData {
  return {
    user_version: 0,
    nextCategoryId: 1,
    nextTransactionId: 1,
    nextBudgetId: 1,
    nextSavingsGoalId: 1,
    nextSavingsEntryId: 1,
    nextRecurringId: 1,
    categories: [],
    transactions: [],
    budgets: [],
    savings_goals: [],
    savings_entries: [],
    recurring_transactions: [],
    app_settings: {},
  };
}

function loadStore(): WebStoreData {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<WebStoreData>;
        const defaults = createEmptyStore();
        return {
          ...defaults,
          ...parsed,
          nextCategoryId:
            typeof parsed.nextCategoryId === 'number' ? parsed.nextCategoryId : 1,
          nextTransactionId:
            typeof parsed.nextTransactionId === 'number' ? parsed.nextTransactionId : 1,
          nextBudgetId:
            typeof parsed.nextBudgetId === 'number' ? parsed.nextBudgetId : 1,
          nextSavingsGoalId:
            typeof parsed.nextSavingsGoalId === 'number' ? parsed.nextSavingsGoalId : 1,
          nextSavingsEntryId:
            typeof parsed.nextSavingsEntryId === 'number' ? parsed.nextSavingsEntryId : 1,
          nextRecurringId:
            typeof parsed.nextRecurringId === 'number' ? parsed.nextRecurringId : 1,
          categories: Array.isArray(parsed.categories) ? parsed.categories : [],
          transactions: Array.isArray(parsed.transactions) ? parsed.transactions : [],
          budgets: Array.isArray(parsed.budgets) ? parsed.budgets : [],
          savings_goals: Array.isArray(parsed.savings_goals) ? parsed.savings_goals : [],
          savings_entries: Array.isArray(parsed.savings_entries)
            ? parsed.savings_entries
            : [],
          recurring_transactions: Array.isArray(parsed.recurring_transactions)
            ? parsed.recurring_transactions
            : [],
          app_settings:
            parsed.app_settings && typeof parsed.app_settings === 'object'
              ? parsed.app_settings
              : {},
        };
      }
    }
  } catch {
  }
  return createEmptyStore();
}

function saveStore(store: WebStoreData): void {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
    }
  } catch {
  }
}

export interface SQLiteCompatibleDatabase {
  execAsync(source: string): Promise<void>;
  runAsync(
    source: string,
    params?: (string | number | null)[]
  ): Promise<{ lastInsertRowId: number; changes: number }>;
  getFirstAsync<T>(
    source: string,
    params?: (string | number | null)[]
  ): Promise<T | null>;
  getAllAsync<T>(
    source: string,
    params?: (string | number | null)[]
  ): Promise<T[]>;
}

export function createWebSQLiteDatabase(): SQLiteCompatibleDatabase {
  let store = loadStore();

  const normalize = (sql: string) => sql.replace(/\s+/g, ' ').trim();

  const joinRecurringWithCategory = (r: RecurringTransaction) => {
    const cat = store.categories.find((c) => c.id === r.category_id);
    if (!cat) return null;
    return {
      ...r,
      category_name: cat.name,
      category_color_key: cat.color_key,
      category_icon_name: cat.icon_name,
    };
  };

  const executeSelectAll = <T>(
    rawSql: string,
    params: (string | number | null)[] = []
  ): T[] => {
    store = loadStore();
    const sql = normalize(rawSql);

    if (sql.toUpperCase() === 'PRAGMA USER_VERSION') {
      return [{ user_version: store.user_version } as unknown as T];
    }

    if (sql.includes('FROM app_settings WHERE key = ?')) {
      const key = String(params[0] ?? '');
      const entry = store.app_settings[key];
      return entry ? ([{ value: entry.value } as unknown as T]) : [];
    }

    if (sql.includes('COUNT(t.id) AS transaction_count FROM categories c')) {
      const filterType = sql.includes('WHERE c.type = ?')
        ? (String(params[0]) as TransactionType)
        : undefined;
      const filtered = filterType
        ? store.categories.filter((c) => c.type === filterType)
        : [...store.categories];

      const withCounts = filtered.map((c) => ({
        ...c,
        transaction_count: store.transactions.filter((t) => t.category_id === c.id).length,
      }));

      withCounts.sort((a, b) => {
        if (!filterType && a.type !== b.type) {
          return a.type.localeCompare(b.type);
        }
        return a.name.localeCompare(b.name);
      });

      return withCounts as unknown as T[];
    }

    if (
      sql.includes('FROM categories WHERE id = ?') &&
      !sql.includes('lower(name)')
    ) {
      const id = Number(params[0]);
      const found = store.categories.find((c) => c.id === id);
      return found ? ([found as unknown as T]) : [];
    }

    if (sql.includes('FROM categories WHERE lower(name) = lower(?) AND type = ?')) {
      const name = String(params[0] ?? '').toLowerCase();
      const type = String(params[1] ?? '');
      const excludeId = sql.includes('AND id != ?') ? Number(params[2]) : null;
      const found = store.categories.find(
        (c) =>
          c.name.toLowerCase() === name &&
          c.type === type &&
          (excludeId === null || c.id !== excludeId)
      );
      return found ? ([{ id: found.id } as unknown as T]) : [];
    }

    if (sql.includes('SELECT COUNT(*) AS cnt FROM transactions WHERE category_id = ?')) {
      const categoryId = Number(params[0]);
      const cnt = store.transactions.filter((t) => t.category_id === categoryId).length;
      return [{ cnt } as unknown as T];
    }

    if (
      sql.includes('SELECT COUNT(*) AS cnt FROM recurring_transactions WHERE category_id = ?')
    ) {
      const categoryId = Number(params[0]);
      const cnt = store.recurring_transactions.filter(
        (r) => r.category_id === categoryId
      ).length;
      return [{ cnt } as unknown as T];
    }

    if (sql.includes('FROM transactions t INNER JOIN categories c ON c.id = t.category_id')) {
      if (sql.includes('WHERE t.id = ?')) {
        const id = Number(params[0]);
        const t = store.transactions.find((row) => row.id === id);
        if (!t) {
          return [];
        }
        const cat = store.categories.find((c) => c.id === t.category_id);
        if (!cat) {
          return [];
        }
        return [
          {
            ...t,
            category_name: cat.name,
            category_color_key: cat.color_key,
            category_icon_name: cat.icon_name,
          } as unknown as T,
        ];
      }

      if (sql.includes('GROUP BY c.id, c.name, c.color_key, c.icon_name')) {
        const monthYear = String(params[0] ?? '');
        const monthExpenses = store.transactions.filter(
          (t) => t.type === 'expense' && t.transaction_date.slice(0, 7) === monthYear
        );
        const grouped = new Map<
          number,
          {
            category_id: number;
            category_name: string;
            color_key: CategoryColorKey;
            icon_name: string;
            total_amount: number;
            transaction_count: number;
          }
        >();

        for (const t of monthExpenses) {
          const cat = store.categories.find((c) => c.id === t.category_id);
          if (!cat) continue;
          const existing = grouped.get(cat.id);
          if (existing) {
            existing.total_amount += t.amount;
            existing.transaction_count += 1;
          } else {
            grouped.set(cat.id, {
              category_id: cat.id,
              category_name: cat.name,
              color_key: cat.color_key,
              icon_name: cat.icon_name,
              total_amount: t.amount,
              transaction_count: 1,
            });
          }
        }

        const result = Array.from(grouped.values()).filter((g) => g.total_amount > 0);
        result.sort(
          (a, b) =>
            b.total_amount - a.total_amount || a.category_name.localeCompare(b.category_name)
        );
        return result as unknown as T[];
      }

      let paramIdx = 0;
      let rows = store.transactions
        .map((t) => {
          const cat = store.categories.find((c) => c.id === t.category_id);
          if (!cat) return null;
          return {
            ...t,
            category_name: cat.name,
            category_color_key: cat.color_key,
            category_icon_name: cat.icon_name,
          };
        })
        .filter((r): r is NonNullable<typeof r> => r !== null);

      if (sql.includes('substr(t.transaction_date, 1, 7) = ?')) {
        const monthYear = String(params[paramIdx++]);
        rows = rows.filter((r) => r.transaction_date.slice(0, 7) === monthYear);
      }

      if (sql.includes('t.type = ?')) {
        const type = String(params[paramIdx++]);
        rows = rows.filter((r) => r.type === type);
      }

      if (sql.includes('t.category_id = ?')) {
        const categoryId = Number(params[paramIdx++]);
        rows = rows.filter((r) => r.category_id === categoryId);
      }

      if (sql.includes('lower(t.note) LIKE lower(?)')) {
        const rawPattern = String(params[paramIdx++]).replace(/^%|%$/g, '').toLowerCase();
        paramIdx++;
        rows = rows.filter(
          (r) =>
            r.note.toLowerCase().includes(rawPattern) ||
            r.category_name.toLowerCase().includes(rawPattern)
        );
      }

      rows.sort((a, b) => {
        if (b.transaction_date !== a.transaction_date) {
          return b.transaction_date.localeCompare(a.transaction_date);
        }
        return b.id - a.id;
      });

      const limitMatch = sql.match(/LIMIT (\d+)/i);
      if (limitMatch) {
        const limitNum = Number.parseInt(limitMatch[1], 10);
        rows = rows.slice(0, limitNum);
      }

      return rows as unknown as T[];
    }

    if (sql.includes('FROM budgets b INNER JOIN categories c ON c.id = b.category_id')) {
      const monthYear = String(params[0] ?? '');
      const monthBudgets = store.budgets.filter((b) => b.month_year === monthYear);

      const items = monthBudgets
        .map((b) => {
          const cat = store.categories.find((c) => c.id === b.category_id);
          if (!cat) return null;
          const spentAmount = store.transactions
            .filter(
              (t) =>
                t.category_id === b.category_id &&
                t.type === 'expense' &&
                t.transaction_date.slice(0, 7) === b.month_year
            )
            .reduce((acc, cur) => acc + cur.amount, 0);

          const remainingAmount = b.limit_amount - spentAmount;
          const rawRatio = spentAmount / b.limit_amount;
          const usagePercentage = Math.round(rawRatio * 1000) / 10;
          const status =
            spentAmount >= b.limit_amount
              ? 'overbudget'
              : rawRatio >= 0.8
              ? 'warning'
              : 'safe';

          return {
            budget_id: b.id,
            category_id: b.category_id,
            category_name: cat.name,
            color_key: cat.color_key,
            icon_name: cat.icon_name,
            month_year: b.month_year,
            limit_amount: b.limit_amount,
            spent_amount: spentAmount,
            remaining_amount: remainingAmount,
            usage_percentage: usagePercentage,
            status,
          };
        })
        .filter((item): item is NonNullable<typeof item> => item !== null);

      items.sort(
        (a, b) =>
          b.usage_percentage - a.usage_percentage ||
          a.category_name.localeCompare(b.category_name)
      );

      return items as unknown as T[];
    }

    if (sql.includes('AS total_income') && sql.includes('AS total_expense')) {
      const total_income = store.transactions
        .filter((t) => t.type === 'income')
        .reduce((acc, cur) => acc + cur.amount, 0);
      const total_expense = store.transactions
        .filter((t) => t.type === 'expense')
        .reduce((acc, cur) => acc + cur.amount, 0);
      return [{ total_income, total_expense } as unknown as T];
    }

    if (sql.includes('AS total_deposit_affect') && sql.includes('AS total_withdraw_affect')) {
      const total_deposit_affect = store.savings_entries
        .filter((e) => e.action === 'deposit' && e.affect_main_balance === 1)
        .reduce((acc, cur) => acc + cur.amount, 0);
      const total_withdraw_affect = store.savings_entries
        .filter((e) => e.action === 'withdraw' && e.affect_main_balance === 1)
        .reduce((acc, cur) => acc + cur.amount, 0);
      return [{ total_deposit_affect, total_withdraw_affect } as unknown as T];
    }

    if (sql.includes('AS total_savings FROM savings_goals')) {
      const total_savings = store.savings_goals.reduce(
        (acc, cur) => acc + cur.current_amount,
        0
      );
      return [{ total_savings } as unknown as T];
    }

    if (sql.includes('AS monthly_income') && sql.includes('AS monthly_expense')) {
      const monthYear = String(params[0] ?? '');
      const monthTx = store.transactions.filter(
        (t) => t.transaction_date.slice(0, 7) === monthYear
      );
      const monthly_income = monthTx
        .filter((t) => t.type === 'income')
        .reduce((acc, cur) => acc + cur.amount, 0);
      const monthly_expense = monthTx
        .filter((t) => t.type === 'expense')
        .reduce((acc, cur) => acc + cur.amount, 0);
      return [{ monthly_income, monthly_expense } as unknown as T];
    }

    if (sql.includes('GROUP BY substr(transaction_date, 1, 7)')) {
      const startMonth = String(params[0] ?? '');
      const endMonth = String(params[1] ?? '');
      const grouped = new Map<
        string,
        { month_year: string; income: number; expense: number }
      >();

      for (const t of store.transactions) {
        const monthYear = t.transaction_date.slice(0, 7);
        if (monthYear < startMonth || monthYear > endMonth) {
          continue;
        }
        const entry = grouped.get(monthYear) ?? {
          month_year: monthYear,
          income: 0,
          expense: 0,
        };
        if (t.type === 'income') {
          entry.income += t.amount;
        } else {
          entry.expense += t.amount;
        }
        grouped.set(monthYear, entry);
      }

      return Array.from(grouped.values()) as unknown as T[];
    }

    if (sql.includes('FROM savings_goals WHERE id = ?')) {
      const id = Number(params[0]);
      const found = store.savings_goals.find((g) => g.id === id);
      return found ? ([found as unknown as T]) : [];
    }

    if (sql.includes('FROM savings_goals')) {
      const rows = [...store.savings_goals].sort((a, b) => {
        if (b.created_at !== a.created_at) {
          return b.created_at.localeCompare(a.created_at);
        }
        return b.id - a.id;
      });
      return rows as unknown as T[];
    }

    if (sql.includes('FROM savings_entries WHERE id = ?')) {
      const id = Number(params[0]);
      const found = store.savings_entries.find((e) => e.id === id);
      return found ? ([found as unknown as T]) : [];
    }

    if (sql.includes('FROM savings_entries WHERE goal_id = ?')) {
      const goalId = Number(params[0]);
      const rows = store.savings_entries
        .filter((e) => e.goal_id === goalId)
        .sort((a, b) => {
          if (b.entry_date !== a.entry_date) {
            return b.entry_date.localeCompare(a.entry_date);
          }
          return b.id - a.id;
        });
      return rows as unknown as T[];
    }

    if (
      sql.includes(
        'FROM recurring_transactions r INNER JOIN categories c ON c.id = r.category_id'
      )
    ) {
      if (sql.includes('WHERE r.id = ?')) {
        const id = Number(params[0]);
        const row = store.recurring_transactions.find((r) => r.id === id);
        if (!row) return [];
        const joined = joinRecurringWithCategory(row);
        return joined ? ([joined as unknown as T]) : [];
      }

      if (sql.includes('WHERE r.is_active = 1 AND r.next_due_date <= ?')) {
        const asOfDate = String(params[0] ?? '');
        const rows = store.recurring_transactions
          .filter((r) => r.is_active === 1 && r.next_due_date <= asOfDate)
          .map(joinRecurringWithCategory)
          .filter((r): r is NonNullable<typeof r> => r !== null)
          .sort((a, b) => {
            if (a.next_due_date !== b.next_due_date) {
              return a.next_due_date.localeCompare(b.next_due_date);
            }
            return a.id - b.id;
          });
        return rows as unknown as T[];
      }

      const rows = store.recurring_transactions
        .map(joinRecurringWithCategory)
        .filter((r): r is NonNullable<typeof r> => r !== null)
        .sort((a, b) => {
          if (b.is_active !== a.is_active) {
            return b.is_active - a.is_active;
          }
          if (a.next_due_date !== b.next_due_date) {
            return a.next_due_date.localeCompare(b.next_due_date);
          }
          return b.id - a.id;
        });
      return rows as unknown as T[];
    }

    return [];
  };

  return {
    async execAsync(source: string): Promise<void> {
      store = loadStore();
      const nowIso = new Date().toISOString();

      if (source.includes('INSERT OR IGNORE INTO app_settings')) {
        if (!store.app_settings.theme_mode) {
          store.app_settings.theme_mode = { value: 'system', updated_at: nowIso };
        }
        if (!store.app_settings.currency_code) {
          store.app_settings.currency_code = { value: 'IDR', updated_at: nowIso };
        }
      }

      if (
        store.user_version < 2 &&
        (source.includes('DROP TRIGGER IF EXISTS trg_prevent_delete_default_category') ||
          source.includes('DELETE FROM categories'))
      ) {
        store.budgets = [];
        store.transactions = [];
        store.categories = [];
        store.nextCategoryId = 1;
        store.nextTransactionId = 1;
        store.nextBudgetId = 1;
      }

      const verMatch = source.match(/PRAGMA user_version\s*=\s*(\d+)/i);
      if (verMatch) {
        store.user_version = Number.parseInt(verMatch[1], 10);
      }
      saveStore(store);
    },

    async runAsync(
      rawSql: string,
      params: (string | number | null)[] = []
    ): Promise<{ lastInsertRowId: number; changes: number }> {
      store = loadStore();
      const sql = normalize(rawSql);
      const nowIso = new Date().toISOString();

      if (sql.startsWith('INSERT INTO app_settings')) {
        const key = String(params[0] ?? '');
        const value = String(params[1] ?? '');
        store.app_settings[key] = { value, updated_at: nowIso };
        saveStore(store);
        return { lastInsertRowId: 0, changes: 1 };
      }

      if (sql.startsWith('INSERT INTO categories')) {
        const id = store.nextCategoryId++;
        store.categories.push({
          id,
          name: String(params[0]),
          type: String(params[1]) as TransactionType,
          color_key: String(params[2]) as CategoryColorKey,
          icon_name: String(params[3]),
          is_default: 0,
          created_at: nowIso,
        });
        saveStore(store);
        return { lastInsertRowId: id, changes: 1 };
      }

      if (sql.startsWith('UPDATE categories')) {
        const name = String(params[0]);
        const colorKey = String(params[1]) as CategoryColorKey;
        const iconName = String(params[2]);
        const id = Number(params[3]);
        const cat = store.categories.find((c) => c.id === id);
        if (cat) {
          cat.name = name;
          cat.color_key = colorKey;
          cat.icon_name = iconName;
          saveStore(store);
          return { lastInsertRowId: id, changes: 1 };
        }
        return { lastInsertRowId: 0, changes: 0 };
      }

      if (sql.startsWith('DELETE FROM categories WHERE id = ?')) {
        const id = Number(params[0]);
        const cat = store.categories.find((c) => c.id === id);
        if (!cat) {
          return { lastInsertRowId: 0, changes: 0 };
        }
        const usedInTx = store.transactions.some((t) => t.category_id === id);
        if (usedInTx) {
          throw new Error('Kategori masih digunakan oleh transaksi.');
        }
        const usedInRecurring = store.recurring_transactions.some(
          (r) => r.category_id === id
        );
        if (usedInRecurring) {
          throw new Error('Kategori masih digunakan oleh transaksi berulang.');
        }
        store.categories = store.categories.filter((c) => c.id !== id);
        store.budgets = store.budgets.filter((b) => b.category_id !== id);
        saveStore(store);
        return { lastInsertRowId: id, changes: 1 };
      }

      if (sql.startsWith('INSERT INTO transactions')) {
        const id = store.nextTransactionId++;
        store.transactions.push({
          id,
          type: String(params[0]) as TransactionType,
          amount: Number(params[1]),
          category_id: Number(params[2]),
          transaction_date: String(params[3]),
          note: String(params[4] ?? ''),
          created_at: nowIso,
          updated_at: nowIso,
        });
        saveStore(store);
        return { lastInsertRowId: id, changes: 1 };
      }

      if (sql.startsWith('UPDATE transactions')) {
        const type = String(params[0]) as TransactionType;
        const amount = Number(params[1]);
        const categoryId = Number(params[2]);
        const transactionDate = String(params[3]);
        const note = String(params[4] ?? '');
        const id = Number(params[5]);
        const tx = store.transactions.find((t) => t.id === id);
        if (tx) {
          tx.type = type;
          tx.amount = amount;
          tx.category_id = categoryId;
          tx.transaction_date = transactionDate;
          tx.note = note;
          tx.updated_at = nowIso;
          saveStore(store);
          return { lastInsertRowId: id, changes: 1 };
        }
        return { lastInsertRowId: 0, changes: 0 };
      }

      if (sql.startsWith('DELETE FROM transactions WHERE id = ?')) {
        const id = Number(params[0]);
        const prevLen = store.transactions.length;
        store.transactions = store.transactions.filter((t) => t.id !== id);
        saveStore(store);
        return { lastInsertRowId: id, changes: prevLen - store.transactions.length };
      }

      if (sql.startsWith('INSERT INTO budgets')) {
        const categoryId = Number(params[0]);
        const monthYear = String(params[1]);
        const limitAmount = Number(params[2]);
        const existing = store.budgets.find(
          (b) => b.category_id === categoryId && b.month_year === monthYear
        );
        if (existing) {
          existing.limit_amount = limitAmount;
          existing.updated_at = nowIso;
          saveStore(store);
          return { lastInsertRowId: existing.id, changes: 1 };
        }
        const id = store.nextBudgetId++;
        store.budgets.push({
          id,
          category_id: categoryId,
          month_year: monthYear,
          limit_amount: limitAmount,
          created_at: nowIso,
          updated_at: nowIso,
        });
        saveStore(store);
        return { lastInsertRowId: id, changes: 1 };
      }

      if (sql.startsWith('DELETE FROM budgets WHERE id = ?')) {
        const id = Number(params[0]);
        const prevLen = store.budgets.length;
        store.budgets = store.budgets.filter((b) => b.id !== id);
        saveStore(store);
        return { lastInsertRowId: id, changes: prevLen - store.budgets.length };
      }

      if (sql.startsWith('INSERT INTO savings_goals')) {
        const id = store.nextSavingsGoalId++;
        store.savings_goals.push({
          id,
          name: String(params[0]),
          target_amount: Number(params[1]),
          current_amount: Number(params[2]),
          color_key: String(params[3]) as CategoryColorKey,
          icon_name: String(params[4]),
          default_affect_balance: Number(params[5]),
          deadline: params[6] ? String(params[6]) : null,
          created_at: nowIso,
          updated_at: nowIso,
        });
        saveStore(store);
        return { lastInsertRowId: id, changes: 1 };
      }

      if (sql.startsWith('UPDATE savings_goals SET current_amount = ?')) {
        const currentAmount = Number(params[0]);
        const id = Number(params[1]);
        const goal = store.savings_goals.find((g) => g.id === id);
        if (goal) {
          goal.current_amount = currentAmount;
          goal.updated_at = nowIso;
          saveStore(store);
          return { lastInsertRowId: id, changes: 1 };
        }
        return { lastInsertRowId: 0, changes: 0 };
      }

      if (sql.startsWith('UPDATE savings_goals SET name = ?')) {
        const id = Number(params[6]);
        const goal = store.savings_goals.find((g) => g.id === id);
        if (goal) {
          goal.name = String(params[0]);
          goal.target_amount = Number(params[1]);
          goal.color_key = String(params[2]) as CategoryColorKey;
          goal.icon_name = String(params[3]);
          goal.default_affect_balance = Number(params[4]);
          goal.deadline = params[5] ? String(params[5]) : null;
          goal.updated_at = nowIso;
          saveStore(store);
          return { lastInsertRowId: id, changes: 1 };
        }
        return { lastInsertRowId: 0, changes: 0 };
      }

      if (sql.startsWith('DELETE FROM savings_goals WHERE id = ?')) {
        const id = Number(params[0]);
        const prevLen = store.savings_goals.length;
        store.savings_goals = store.savings_goals.filter((g) => g.id !== id);
        store.savings_entries = store.savings_entries.filter((e) => e.goal_id !== id);
        saveStore(store);
        return { lastInsertRowId: id, changes: prevLen - store.savings_goals.length };
      }

      if (sql.startsWith('INSERT INTO savings_entries')) {
        const id = store.nextSavingsEntryId++;
        store.savings_entries.push({
          id,
          goal_id: Number(params[0]),
          action: String(params[1]) as SavingsAction,
          amount: Number(params[2]),
          affect_main_balance: Number(params[3]),
          entry_date: String(params[4]),
          note: String(params[5] ?? ''),
          created_at: nowIso,
        });
        saveStore(store);
        return { lastInsertRowId: id, changes: 1 };
      }

      if (sql.startsWith('INSERT INTO recurring_transactions')) {
        const id = store.nextRecurringId++;
        store.recurring_transactions.push({
          id,
          title: String(params[0]),
          type: String(params[1]) as TransactionType,
          amount: Number(params[2]),
          category_id: Number(params[3]),
          frequency: String(params[4]) as RecurringFrequency,
          start_date: String(params[5]),
          next_due_date: String(params[6]),
          note: String(params[7] ?? ''),
          is_active: Number(params[8]),
          last_confirmed_date: null,
          created_at: nowIso,
          updated_at: nowIso,
        });
        saveStore(store);
        return { lastInsertRowId: id, changes: 1 };
      }

      if (
        sql.startsWith('UPDATE recurring_transactions SET next_due_date = ?, last_confirmed_date = ?')
      ) {
        const nextDueDate = String(params[0]);
        const lastConfirmedDate = String(params[1]);
        const id = Number(params[2]);
        const item = store.recurring_transactions.find((r) => r.id === id);
        if (item) {
          item.next_due_date = nextDueDate;
          item.last_confirmed_date = lastConfirmedDate;
          item.updated_at = nowIso;
          saveStore(store);
          return { lastInsertRowId: id, changes: 1 };
        }
        return { lastInsertRowId: 0, changes: 0 };
      }

      if (sql.startsWith('UPDATE recurring_transactions SET next_due_date = ?, updated_at')) {
        const nextDueDate = String(params[0]);
        const id = Number(params[1]);
        const item = store.recurring_transactions.find((r) => r.id === id);
        if (item) {
          item.next_due_date = nextDueDate;
          item.updated_at = nowIso;
          saveStore(store);
          return { lastInsertRowId: id, changes: 1 };
        }
        return { lastInsertRowId: 0, changes: 0 };
      }

      if (sql.startsWith('UPDATE recurring_transactions SET is_active = ?')) {
        const isActive = Number(params[0]);
        const id = Number(params[1]);
        const item = store.recurring_transactions.find((r) => r.id === id);
        if (item) {
          item.is_active = isActive;
          item.updated_at = nowIso;
          saveStore(store);
          return { lastInsertRowId: id, changes: 1 };
        }
        return { lastInsertRowId: 0, changes: 0 };
      }

      if (sql.startsWith('UPDATE recurring_transactions SET title = ?')) {
        const id = Number(params[8]);
        const item = store.recurring_transactions.find((r) => r.id === id);
        if (item) {
          item.title = String(params[0]);
          item.type = String(params[1]) as TransactionType;
          item.amount = Number(params[2]);
          item.category_id = Number(params[3]);
          item.frequency = String(params[4]) as RecurringFrequency;
          item.next_due_date = String(params[5]);
          item.note = String(params[6] ?? '');
          item.is_active = Number(params[7]);
          item.updated_at = nowIso;
          saveStore(store);
          return { lastInsertRowId: id, changes: 1 };
        }
        return { lastInsertRowId: 0, changes: 0 };
      }

      if (sql.startsWith('DELETE FROM recurring_transactions WHERE id = ?')) {
        const id = Number(params[0]);
        const prevLen = store.recurring_transactions.length;
        store.recurring_transactions = store.recurring_transactions.filter(
          (r) => r.id !== id
        );
        saveStore(store);
        return {
          lastInsertRowId: id,
          changes: prevLen - store.recurring_transactions.length,
        };
      }

      return { lastInsertRowId: 0, changes: 0 };
    },

    async getFirstAsync<T>(
      source: string,
      params: (string | number | null)[] = []
    ): Promise<T | null> {
      const all = executeSelectAll<T>(source, params);
      return all[0] ?? null;
    },

    async getAllAsync<T>(
      source: string,
      params: (string | number | null)[] = []
    ): Promise<T[]> {
      return executeSelectAll<T>(source, params);
    },
  };
}
