import { getDatabase } from '../client';
import { CATEGORY_COLOR_KEYS } from '../../theme/colors';
import { getTodayDateString, isValidDateString } from '../../utils/date';
import type {
  CategoryColorKey,
  NewSavingsEntryInput,
  NewSavingsGoalInput,
  SavingsEntry,
  SavingsGoal,
  UpdateSavingsGoalInput,
} from '../../types/models';

const MAX_AMOUNT = 999_999_999_999;

function validateGoalPayload(input: {
  name: string;
  target_amount: number;
  color_key: CategoryColorKey;
  icon_name: string;
  default_affect_balance: boolean;
  deadline?: string | null;
}): {
  name: string;
  target_amount: number;
  color_key: CategoryColorKey;
  icon_name: string;
  default_affect_balance: number;
  deadline: string | null;
} {
  const trimmedName = input.name.trim();
  if (!trimmedName || trimmedName.length > 60) {
    throw new Error('Nama target tabungan wajib diisi (maksimal 60 karakter).');
  }

  const targetAmount = Math.round(input.target_amount);
  if (!Number.isFinite(targetAmount) || targetAmount <= 0) {
    throw new Error('Target nominal tabungan harus lebih dari Rp0.');
  }
  if (targetAmount > MAX_AMOUNT) {
    throw new Error('Nominal target tabungan melebihi batas maksimum.');
  }

  if (!CATEGORY_COLOR_KEYS.includes(input.color_key)) {
    throw new Error('Pilih warna target tabungan yang tersedia.');
  }

  const iconName = input.icon_name.trim() || 'target';
  if (iconName.length > 40) {
    throw new Error('Nama ikon maksimal 40 karakter.');
  }

  const rawDeadline = input.deadline ? input.deadline.trim() : '';
  if (rawDeadline && !isValidDateString(rawDeadline)) {
    throw new Error('Format tanggal target tidak valid (YYYY-MM-DD).');
  }

  return {
    name: trimmedName,
    target_amount: targetAmount,
    color_key: input.color_key,
    icon_name: iconName,
    default_affect_balance: input.default_affect_balance ? 1 : 0,
    deadline: rawDeadline || null,
  };
}

export async function getSavingsGoals(): Promise<SavingsGoal[]> {
  const db = await getDatabase();
  return db.getAllAsync<SavingsGoal>(
    `SELECT
      id,
      name,
      target_amount,
      current_amount,
      color_key,
      icon_name,
      default_affect_balance,
      deadline,
      created_at,
      updated_at
    FROM savings_goals
    ORDER BY created_at DESC, id DESC`
  );
}

export async function getSavingsGoalById(id: number): Promise<SavingsGoal | null> {
  const db = await getDatabase();
  return db.getFirstAsync<SavingsGoal>(
    `SELECT
      id,
      name,
      target_amount,
      current_amount,
      color_key,
      icon_name,
      default_affect_balance,
      deadline,
      created_at,
      updated_at
    FROM savings_goals
    WHERE id = ?`,
    [id]
  );
}

export async function getSavingsEntries(goalId: number): Promise<SavingsEntry[]> {
  const db = await getDatabase();
  return db.getAllAsync<SavingsEntry>(
    `SELECT
      id,
      goal_id,
      action,
      amount,
      affect_main_balance,
      entry_date,
      note,
      created_at
    FROM savings_entries
    WHERE goal_id = ?
    ORDER BY entry_date DESC, id DESC`,
    [goalId]
  );
}

export async function createSavingsGoal(input: NewSavingsGoalInput): Promise<SavingsGoal> {
  const payload = validateGoalPayload(input);

  const rawInitial = input.initial_amount ?? 0;
  const initialAmount = Math.round(rawInitial);
  if (!Number.isFinite(initialAmount) || initialAmount < 0) {
    throw new Error('Saldo awal tabungan tidak boleh bernilai negatif.');
  }
  if (initialAmount > MAX_AMOUNT) {
    throw new Error('Saldo awal tabungan melebihi batas maksimum.');
  }

  const db = await getDatabase();
  const result = await db.runAsync(
    `INSERT INTO savings_goals (
      name,
      target_amount,
      current_amount,
      color_key,
      icon_name,
      default_affect_balance,
      deadline
    ) VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [
      payload.name,
      payload.target_amount,
      initialAmount,
      payload.color_key,
      payload.icon_name,
      payload.default_affect_balance,
      payload.deadline,
    ]
  );

  const goalId = result.lastInsertRowId;
  if (initialAmount > 0) {
    await db.runAsync(
      `INSERT INTO savings_entries (
        goal_id,
        action,
        amount,
        affect_main_balance,
        entry_date,
        note
      ) VALUES (?, ?, ?, ?, ?, ?)`,
      [
        goalId,
        'deposit',
        initialAmount,
        payload.default_affect_balance,
        getTodayDateString(),
        'Saldo awal tabungan',
      ]
    );
  }

  const created = await getSavingsGoalById(goalId);
  if (!created) {
    throw new Error('Gagal membaca target tabungan yang baru dibuat.');
  }
  return created;
}

export async function updateSavingsGoal(
  id: number,
  input: UpdateSavingsGoalInput
): Promise<void> {
  const existing = await getSavingsGoalById(id);
  if (!existing) {
    throw new Error('Target tabungan tidak ditemukan.');
  }

  const payload = validateGoalPayload(input);
  const db = await getDatabase();
  await db.runAsync(
    `UPDATE savings_goals
     SET name = ?,
         target_amount = ?,
         color_key = ?,
         icon_name = ?,
         default_affect_balance = ?,
         deadline = ?,
         updated_at = strftime('%Y-%m-%dT%H:%M:%SZ', 'now')
     WHERE id = ?`,
    [
      payload.name,
      payload.target_amount,
      payload.color_key,
      payload.icon_name,
      payload.default_affect_balance,
      payload.deadline,
      id,
    ]
  );
}

export async function deleteSavingsGoal(id: number): Promise<void> {
  const db = await getDatabase();
  await db.runAsync(`DELETE FROM savings_goals WHERE id = ?`, [id]);
}

export async function addSavingsEntry(input: NewSavingsEntryInput): Promise<SavingsEntry> {
  const goal = await getSavingsGoalById(input.goal_id);
  if (!goal) {
    throw new Error('Target tabungan tidak ditemukan.');
  }

  if (input.action !== 'deposit' && input.action !== 'withdraw') {
    throw new Error('Pilih aksi tabungan yang valid.');
  }

  const cleanAmount = Math.round(input.amount);
  if (!Number.isFinite(cleanAmount) || cleanAmount <= 0) {
    throw new Error('Masukkan nominal lebih dari Rp0.');
  }
  if (cleanAmount > MAX_AMOUNT) {
    throw new Error('Nominal melebihi batas maksimum.');
  }

  if (input.action === 'withdraw' && cleanAmount > goal.current_amount) {
    throw new Error('Nominal penarikan melebihi saldo tabungan saat ini.');
  }

  if (!isValidDateString(input.entry_date)) {
    throw new Error('Format tanggal transaksi tabungan tidak valid (YYYY-MM-DD).');
  }

  const trimmedNote = (input.note ?? '').trim();
  if (trimmedNote.length > 200) {
    throw new Error('Catatan maksimal 200 karakter.');
  }

  const affectMainBalance = input.affect_main_balance ? 1 : 0;
  const nextAmount =
    input.action === 'deposit'
      ? goal.current_amount + cleanAmount
      : goal.current_amount - cleanAmount;

  const db = await getDatabase();
  const entryResult = await db.runAsync(
    `INSERT INTO savings_entries (
      goal_id,
      action,
      amount,
      affect_main_balance,
      entry_date,
      note
    ) VALUES (?, ?, ?, ?, ?, ?)`,
    [
      goal.id,
      input.action,
      cleanAmount,
      affectMainBalance,
      input.entry_date,
      trimmedNote,
    ]
  );

  await db.runAsync(
    `UPDATE savings_goals
     SET current_amount = ?,
         updated_at = strftime('%Y-%m-%dT%H:%M:%SZ', 'now')
     WHERE id = ?`,
    [nextAmount, goal.id]
  );

  const created = await db.getFirstAsync<SavingsEntry>(
    `SELECT
      id,
      goal_id,
      action,
      amount,
      affect_main_balance,
      entry_date,
      note,
      created_at
    FROM savings_entries
    WHERE id = ?`,
    [entryResult.lastInsertRowId]
  );
  if (!created) {
    throw new Error('Gagal membaca riwayat tabungan yang baru dibuat.');
  }
  return created;
}
