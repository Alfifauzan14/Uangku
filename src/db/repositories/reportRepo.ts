import { getDatabase } from '../client';
import {
  getRecentMonthYears,
  getShortMonthLabel,
  isValidMonthYear,
} from '../../utils/date';
import type {
  CategoryBreakdownItem,
  MonthlySummary,
  MonthlyTrendPoint,
} from '../../types/models';

export async function getMonthlySummary(monthYear: string): Promise<MonthlySummary> {
  if (!isValidMonthYear(monthYear)) {
    throw new Error('Periode bulan laporan tidak valid.');
  }

  const db = await getDatabase();

  const totalBalanceRow = await db.getFirstAsync<{
    total_income: number;
    total_expense: number;
  }>(
    `SELECT
      COALESCE(SUM(CASE WHEN type = 'income' THEN amount ELSE 0 END), 0) AS total_income,
      COALESCE(SUM(CASE WHEN type = 'expense' THEN amount ELSE 0 END), 0) AS total_expense
    FROM transactions`
  );

  const savingsFlowRow = await db.getFirstAsync<{
    total_deposit_affect: number;
    total_withdraw_affect: number;
  }>(
    `SELECT
      COALESCE(SUM(CASE WHEN action = 'deposit' AND affect_main_balance = 1 THEN amount ELSE 0 END), 0) AS total_deposit_affect,
      COALESCE(SUM(CASE WHEN action = 'withdraw' AND affect_main_balance = 1 THEN amount ELSE 0 END), 0) AS total_withdraw_affect
    FROM savings_entries`
  );

  const totalSavingsRow = await db.getFirstAsync<{
    total_savings: number;
  }>(`SELECT COALESCE(SUM(current_amount), 0) AS total_savings FROM savings_goals`);

  const totalIncomeAllTime = totalBalanceRow?.total_income ?? 0;
  const totalExpenseAllTime = totalBalanceRow?.total_expense ?? 0;
  const netSavingsAffectingBalance =
    (savingsFlowRow?.total_deposit_affect ?? 0) -
    (savingsFlowRow?.total_withdraw_affect ?? 0);
  const totalBalance =
    totalIncomeAllTime - totalExpenseAllTime - netSavingsAffectingBalance;
  const totalSavings = totalSavingsRow?.total_savings ?? 0;

  const monthlyRow = await db.getFirstAsync<{
    monthly_income: number;
    monthly_expense: number;
  }>(
    `SELECT
      COALESCE(SUM(CASE WHEN type = 'income' THEN amount ELSE 0 END), 0) AS monthly_income,
      COALESCE(SUM(CASE WHEN type = 'expense' THEN amount ELSE 0 END), 0) AS monthly_expense
    FROM transactions
    WHERE substr(transaction_date, 1, 7) = ?`,
    [monthYear]
  );

  const monthlyIncome = monthlyRow?.monthly_income ?? 0;
  const monthlyExpense = monthlyRow?.monthly_expense ?? 0;

  const rawBreakdown = await db.getAllAsync<{
    category_id: number;
    category_name: string;
    color_key: CategoryBreakdownItem['color_key'];
    icon_name: string;
    total_amount: number;
    transaction_count: number;
  }>(
    `SELECT
      c.id AS category_id,
      c.name AS category_name,
      c.color_key,
      c.icon_name,
      COALESCE(SUM(t.amount), 0) AS total_amount,
      COUNT(t.id) AS transaction_count
    FROM transactions t
    INNER JOIN categories c ON c.id = t.category_id
    WHERE t.type = 'expense'
      AND substr(t.transaction_date, 1, 7) = ?
    GROUP BY c.id, c.name, c.color_key, c.icon_name
    HAVING total_amount > 0
    ORDER BY total_amount DESC, c.name ASC`,
    [monthYear]
  );

  const expenseBreakdown: CategoryBreakdownItem[] = rawBreakdown.map((item) => ({
    ...item,
    percentage:
      monthlyExpense > 0
        ? Math.round((item.total_amount / monthlyExpense) * 1000) / 10
        : 0,
  }));

  return {
    month_year: monthYear,
    total_balance: totalBalance,
    total_savings: totalSavings,
    monthly_income: monthlyIncome,
    monthly_expense: monthlyExpense,
    monthly_net: monthlyIncome - monthlyExpense,
    expense_breakdown: expenseBreakdown,
  };
}

export async function getMonthlyTrend(
  endMonthYear: string,
  monthsCount = 6
): Promise<MonthlyTrendPoint[]> {
  if (!isValidMonthYear(endMonthYear)) {
    throw new Error('Periode bulan laporan tidak valid.');
  }

  const months = getRecentMonthYears(endMonthYear, monthsCount);
  if (months.length === 0) {
    return [];
  }

  const db = await getDatabase();
  const rows = await db.getAllAsync<{
    month_year: string;
    income: number;
    expense: number;
  }>(
    `SELECT
      substr(transaction_date, 1, 7) AS month_year,
      COALESCE(SUM(CASE WHEN type = 'income' THEN amount ELSE 0 END), 0) AS income,
      COALESCE(SUM(CASE WHEN type = 'expense' THEN amount ELSE 0 END), 0) AS expense
    FROM transactions
    WHERE substr(transaction_date, 1, 7) >= ?
      AND substr(transaction_date, 1, 7) <= ?
    GROUP BY substr(transaction_date, 1, 7)`,
    [months[0], months[months.length - 1]]
  );

  const byMonth = new Map(rows.map((r) => [r.month_year, r]));

  return months.map((monthYear) => {
    const row = byMonth.get(monthYear);
    const income = row?.income ?? 0;
    const expense = row?.expense ?? 0;
    return {
      month_year: monthYear,
      label: getShortMonthLabel(monthYear),
      income,
      expense,
      net: income - expense,
    };
  });
}
