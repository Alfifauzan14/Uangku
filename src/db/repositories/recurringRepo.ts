import { getDatabase } from '../client';
import {
  advanceDateByFrequency,
  getTodayDateString,
  isValidDateString,
} from '../../utils/date';
import { getCategoryById } from './categoryRepo';
import type {
  NewRecurringInput,
  RecurringFrequency,
  RecurringTransactionWithCategory,
  TransactionType,
  UpdateRecurringInput,
} from '../../types/models';

const MAX_AMOUNT = 999_999_999_999;
const VALID_FREQUENCIES: RecurringFrequency[] = ['daily', 'weekly', 'monthly', 'yearly'];

const BASE_RECURRING_SELECT = `
  SELECT
    r.id,
    r.title,
    r.type,
    r.amount,
    r.category_id,
    r.frequency,
    r.start_date,
    r.next_due_date,
    r.note,
    r.is_active,
    r.last_confirmed_date,
    r.created_at,
    r.updated_at,
    c.name AS category_name,
    c.color_key AS category_color_key,
    c.icon_name AS category_icon_name
  FROM recurring_transactions r
  INNER JOIN categories c ON c.id = r.category_id
`;

async function validateRecurringPayload(input: {
  title: string;
  type: TransactionType;
  amount: number;
  category_id: number;
  frequency: RecurringFrequency;
  dateStr: string;
  note?: string;
}): Promise<{
  title: string;
  type: TransactionType;
  amount: number;
  category_id: number;
  frequency: RecurringFrequency;
  dateStr: string;
  note: string;
}> {
  const trimmedTitle = input.title.trim();
  if (!trimmedTitle || trimmedTitle.length > 60) {
    throw new Error('Judul transaksi berulang wajib diisi (maksimal 60 karakter).');
  }

  if (input.type !== 'income' && input.type !== 'expense') {
    throw new Error('Pilih jenis transaksi yang valid.');
  }

  const cleanAmount = Math.round(input.amount);
  if (!Number.isFinite(cleanAmount) || cleanAmount <= 0) {
    throw new Error('Masukkan nominal lebih dari Rp0.');
  }
  if (cleanAmount > MAX_AMOUNT) {
    throw new Error('Nominal melebihi batas maksimum.');
  }

  if (!input.category_id || input.category_id <= 0) {
    throw new Error('Pilih kategori transaksi terlebih dahulu.');
  }

  const category = await getCategoryById(input.category_id);
  if (!category) {
    throw new Error('Kategori yang dipilih tidak ditemukan.');
  }
  if (category.type !== input.type) {
    throw new Error('Pilih jenis transaksi yang sesuai dengan kategori.');
  }

  if (!VALID_FREQUENCIES.includes(input.frequency)) {
    throw new Error('Frekuensi pengulangan tidak valid.');
  }

  if (!isValidDateString(input.dateStr)) {
    throw new Error('Format tanggal jadwal tidak valid (YYYY-MM-DD).');
  }

  const trimmedNote = (input.note ?? '').trim();
  if (trimmedNote.length > 200) {
    throw new Error('Catatan maksimal 200 karakter.');
  }

  return {
    title: trimmedTitle,
    type: input.type,
    amount: cleanAmount,
    category_id: input.category_id,
    frequency: input.frequency,
    dateStr: input.dateStr,
    note: trimmedNote,
  };
}

export async function getRecurringTransactions(): Promise<
  RecurringTransactionWithCategory[]
> {
  const db = await getDatabase();
  return db.getAllAsync<RecurringTransactionWithCategory>(
    `${BASE_RECURRING_SELECT}
    ORDER BY r.is_active DESC, r.next_due_date ASC, r.id DESC`
  );
}

export async function getRecurringTransactionById(
  id: number
): Promise<RecurringTransactionWithCategory | null> {
  const db = await getDatabase();
  return db.getFirstAsync<RecurringTransactionWithCategory>(
    `${BASE_RECURRING_SELECT}
    WHERE r.id = ?`,
    [id]
  );
}

export async function getDueRecurringTransactions(
  asOfDate: string = getTodayDateString()
): Promise<RecurringTransactionWithCategory[]> {
  if (!isValidDateString(asOfDate)) {
    throw new Error('Format tanggal acuan tidak valid (YYYY-MM-DD).');
  }

  const db = await getDatabase();
  return db.getAllAsync<RecurringTransactionWithCategory>(
    `${BASE_RECURRING_SELECT}
    WHERE r.is_active = 1
      AND r.next_due_date <= ?
    ORDER BY r.next_due_date ASC, r.id ASC`,
    [asOfDate]
  );
}

export async function createRecurringTransaction(
  input: NewRecurringInput
): Promise<RecurringTransactionWithCategory> {
  const payload = await validateRecurringPayload({
    title: input.title,
    type: input.type,
    amount: input.amount,
    category_id: input.category_id,
    frequency: input.frequency,
    dateStr: input.start_date,
    note: input.note,
  });

  const db = await getDatabase();
  const result = await db.runAsync(
    `INSERT INTO recurring_transactions (
      title,
      type,
      amount,
      category_id,
      frequency,
      start_date,
      next_due_date,
      note,
      is_active
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      payload.title,
      payload.type,
      payload.amount,
      payload.category_id,
      payload.frequency,
      payload.dateStr,
      payload.dateStr,
      payload.note,
      1,
    ]
  );

  const created = await getRecurringTransactionById(result.lastInsertRowId);
  if (!created) {
    throw new Error('Gagal membaca transaksi berulang yang baru dibuat.');
  }
  return created;
}

export async function updateRecurringTransaction(
  id: number,
  input: UpdateRecurringInput
): Promise<void> {
  const existing = await getRecurringTransactionById(id);
  if (!existing) {
    throw new Error('Transaksi berulang tidak ditemukan.');
  }

  const payload = await validateRecurringPayload({
    title: input.title,
    type: input.type,
    amount: input.amount,
    category_id: input.category_id,
    frequency: input.frequency,
    dateStr: input.next_due_date,
    note: input.note,
  });

  const nextActive =
    input.is_active !== undefined ? (input.is_active ? 1 : 0) : existing.is_active;

  const db = await getDatabase();
  await db.runAsync(
    `UPDATE recurring_transactions
     SET title = ?,
         type = ?,
         amount = ?,
         category_id = ?,
         frequency = ?,
         next_due_date = ?,
         note = ?,
         is_active = ?,
         updated_at = strftime('%Y-%m-%dT%H:%M:%SZ', 'now')
     WHERE id = ?`,
    [
      payload.title,
      payload.type,
      payload.amount,
      payload.category_id,
      payload.frequency,
      payload.dateStr,
      payload.note,
      nextActive,
      id,
    ]
  );
}

export async function toggleRecurringActive(
  id: number,
  isActive: boolean
): Promise<void> {
  const existing = await getRecurringTransactionById(id);
  if (!existing) {
    throw new Error('Transaksi berulang tidak ditemukan.');
  }

  const db = await getDatabase();
  await db.runAsync(
    `UPDATE recurring_transactions
     SET is_active = ?,
         updated_at = strftime('%Y-%m-%dT%H:%M:%SZ', 'now')
     WHERE id = ?`,
    [isActive ? 1 : 0, id]
  );
}

export async function deleteRecurringTransaction(id: number): Promise<void> {
  const db = await getDatabase();
  await db.runAsync(`DELETE FROM recurring_transactions WHERE id = ?`, [id]);
}

export async function confirmRecurringTransaction(id: number): Promise<number> {
  const item = await getRecurringTransactionById(id);
  if (!item) {
    throw new Error('Transaksi berulang tidak ditemukan.');
  }

  const category = await getCategoryById(item.category_id);
  if (!category) {
    throw new Error('Kategori transaksi berulang tidak ditemukan.');
  }
  if (category.type !== item.type) {
    throw new Error('Jenis transaksi tidak sesuai dengan kategori.');
  }

  const db = await getDatabase();
  const txNote = (item.note.trim() || item.title).slice(0, 200);
  const txResult = await db.runAsync(
    `INSERT INTO transactions (type, amount, category_id, transaction_date, note)
     VALUES (?, ?, ?, ?, ?)`,
    [item.type, item.amount, item.category_id, item.next_due_date, txNote]
  );

  const nextDueDate = advanceDateByFrequency(item.next_due_date, item.frequency);
  const confirmedDate = getTodayDateString();

  await db.runAsync(
    `UPDATE recurring_transactions
     SET next_due_date = ?,
         last_confirmed_date = ?,
         updated_at = strftime('%Y-%m-%dT%H:%M:%SZ', 'now')
     WHERE id = ?`,
    [nextDueDate, confirmedDate, id]
  );

  return txResult.lastInsertRowId;
}

export async function skipRecurringTransaction(id: number): Promise<void> {
  const item = await getRecurringTransactionById(id);
  if (!item) {
    throw new Error('Transaksi berulang tidak ditemukan.');
  }

  const nextDueDate = advanceDateByFrequency(item.next_due_date, item.frequency);
  const db = await getDatabase();
  await db.runAsync(
    `UPDATE recurring_transactions
     SET next_due_date = ?,
         updated_at = strftime('%Y-%m-%dT%H:%M:%SZ', 'now')
     WHERE id = ?`,
    [nextDueDate, id]
  );
}
