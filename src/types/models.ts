export type TransactionType = 'income' | 'expense';

export type CategoryColorKey =
  | 'amber'
  | 'cobalt'
  | 'teal'
  | 'terracotta'
  | 'plum'
  | 'violet'
  | 'green';

export type BudgetStatus = 'safe' | 'warning' | 'overbudget';

export type ThemeMode = 'light' | 'dark' | 'system';

export interface Category {
  id: number;
  name: string;
  type: TransactionType;
  color_key: CategoryColorKey;
  icon_name: string;
  is_default: number;
  created_at: string;
}

export interface CategoryWithCount extends Category {
  transaction_count: number;
}

export interface NewCategoryInput {
  name: string;
  type: TransactionType;
  color_key: CategoryColorKey;
  icon_name: string;
}

export interface UpdateCategoryInput {
  name?: string;
  color_key?: CategoryColorKey;
  icon_name?: string;
}

export interface Transaction {
  id: number;
  type: TransactionType;
  amount: number;
  category_id: number;
  transaction_date: string;
  note: string;
  created_at: string;
  updated_at: string;
}

export interface TransactionWithCategory extends Transaction {
  category_name: string;
  category_color_key: CategoryColorKey;
  category_icon_name: string;
}

export interface NewTransactionInput {
  type: TransactionType;
  amount: number;
  category_id: number;
  transaction_date: string;
  note?: string;
}

export interface UpdateTransactionInput {
  type: TransactionType;
  amount: number;
  category_id: number;
  transaction_date: string;
  note?: string;
}

export interface TransactionFilter {
  monthYear?: string;
  type?: 'all' | TransactionType;
  categoryId?: number | null;
  searchQuery?: string;
  limit?: number;
}

export interface BudgetStatusItem {
  budget_id: number;
  category_id: number;
  category_name: string;
  color_key: CategoryColorKey;
  icon_name: string;
  month_year: string;
  limit_amount: number;
  spent_amount: number;
  remaining_amount: number;
  usage_percentage: number;
  status: BudgetStatus;
}

export interface CategoryBreakdownItem {
  category_id: number;
  category_name: string;
  color_key: CategoryColorKey;
  icon_name: string;
  total_amount: number;
  percentage: number;
  transaction_count: number;
}

export interface MonthlyTrendPoint {
  month_year: string;
  label: string;
  income: number;
  expense: number;
  net: number;
}

export interface MonthlySummary {
  month_year: string;
  total_balance: number;
  total_savings: number;
  monthly_income: number;
  monthly_expense: number;
  monthly_net: number;
  expense_breakdown: CategoryBreakdownItem[];
}

export type RecurringFrequency = 'daily' | 'weekly' | 'monthly' | 'yearly';

export interface RecurringTransaction {
  id: number;
  title: string;
  type: TransactionType;
  amount: number;
  category_id: number;
  frequency: RecurringFrequency;
  start_date: string;
  next_due_date: string;
  note: string;
  is_active: number;
  last_confirmed_date: string | null;
  created_at: string;
  updated_at: string;
}

export interface RecurringTransactionWithCategory extends RecurringTransaction {
  category_name: string;
  category_color_key: CategoryColorKey;
  category_icon_name: string;
}

export interface NewRecurringInput {
  title: string;
  type: TransactionType;
  amount: number;
  category_id: number;
  frequency: RecurringFrequency;
  start_date: string;
  note?: string;
}

export interface UpdateRecurringInput {
  title: string;
  type: TransactionType;
  amount: number;
  category_id: number;
  frequency: RecurringFrequency;
  next_due_date: string;
  note?: string;
  is_active?: number;
}

export type SavingsAction = 'deposit' | 'withdraw';

export interface SavingsGoal {
  id: number;
  name: string;
  target_amount: number;
  current_amount: number;
  color_key: CategoryColorKey;
  icon_name: string;
  default_affect_balance: number;
  deadline: string | null;
  created_at: string;
  updated_at: string;
}

export interface SavingsEntry {
  id: number;
  goal_id: number;
  action: SavingsAction;
  amount: number;
  affect_main_balance: number;
  entry_date: string;
  note: string;
  created_at: string;
}

export interface NewSavingsGoalInput {
  name: string;
  target_amount: number;
  initial_amount?: number;
  color_key: CategoryColorKey;
  icon_name: string;
  default_affect_balance: boolean;
  deadline?: string | null;
}

export interface UpdateSavingsGoalInput {
  name: string;
  target_amount: number;
  color_key: CategoryColorKey;
  icon_name: string;
  default_affect_balance: boolean;
  deadline?: string | null;
}

export interface NewSavingsEntryInput {
  goal_id: number;
  action: SavingsAction;
  amount: number;
  affect_main_balance: boolean;
  entry_date: string;
  note?: string;
}
