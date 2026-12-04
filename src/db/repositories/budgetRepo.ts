import { getDatabase } from '../client';
import { isValidMonthYear } from '../../utils/date';
import { getCategoryById } from './categoryRepo';
import type { BudgetStatusItem } from '../../types/models';

export async function getBudgetsByMonth(monthYear: string): Promise<BudgetStatusItem[]> {
  if (!isValidMonthYear(monthYear)) {
    throw new Error('Periode bulan anggaran tidak valid.');
  }

  const db = await getDatabase();

  const rows = await db.getAllAsync<BudgetStatusItem>(
    `SELECT
      b.id AS budget_id,
      b.category_id,
      c.name AS category_name,
      c.color_key,
      c.icon_name,
      b.month_year,
      b.limit_amount,
      COALESCE(SUM(t.amount), 0) AS spent_amount,
      (b.limit_amount - COALESCE(SUM(t.amount), 0)) AS remaining_amount,
      ROUND((CAST(COALESCE(SUM(t.amount), 0) AS REAL) / b.limit_amount) * 100, 1) AS usage_percentage,
      CASE
        WHEN COALESCE(SUM(t.amount), 0) >= b.limit_amount THEN 'overbudget'
        WHEN (CAST(COALESCE(SUM(t.amount), 0) AS REAL) / b.limit_amount) >= 0.80 THEN 'warning'
        ELSE 'safe'
      END AS status
    FROM budgets b
    INNER JOIN categories c ON c.id = b.category_id
    LEFT JOIN transactions t
      ON t.category_id = b.category_id
      AND t.type = 'expense'
      AND substr(t.transaction_date, 1, 7) = b.month_year
    WHERE b.month_year = ?
    GROUP BY b.id, b.category_id, c.name, c.color_key, c.icon_name, b.month_year, b.limit_amount
    ORDER BY usage_percentage DESC, c.name ASC`,
    [monthYear]
  );

  return rows;
}

export async function upsertBudget(
  categoryId: number,
  monthYear: string,
  limitAmount: number
): Promise<void> {
  if (!isValidMonthYear(monthYear)) {
    throw new Error('Periode bulan anggaran tidak valid.');
  }

  const cleanLimit = Math.round(limitAmount);
  if (!Number.isFinite(cleanLimit) || cleanLimit <= 0) {
    throw new Error('Masukkan batas anggaran lebih dari Rp0.');
  }

  const category = await getCategoryById(categoryId);
  if (!category) {
    throw new Error('Kategori tidak ditemukan.');
  }
  if (category.type !== 'expense') {
    throw new Error('Anggaran bulanan hanya dapat diatur untuk kategori pengeluaran.');
  }

  const db = await getDatabase();
  await db.runAsync(
    `INSERT INTO budgets (category_id, month_year, limit_amount)
     VALUES (?, ?, ?)
     ON CONFLICT(category_id, month_year)
     DO UPDATE SET
       limit_amount = excluded.limit_amount,
       updated_at = strftime('%Y-%m-%dT%H:%M:%SZ', 'now')`,
    [categoryId, monthYear, cleanLimit]
  );
}

export async function deleteBudget(id: number): Promise<void> {
  const db = await getDatabase();
  await db.runAsync(`DELETE FROM budgets WHERE id = ?`, [id]);
}
