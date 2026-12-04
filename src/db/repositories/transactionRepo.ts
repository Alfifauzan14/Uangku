import { getDatabase } from '../client';
import { isValidDateString, isValidMonthYear } from '../../utils/date';
import { getCategoryById } from './categoryRepo';
import type {
  NewTransactionInput,
  TransactionFilter,
  TransactionWithCategory,
  UpdateTransactionInput,
} from '../../types/models';

export async function getTransactions(
  filter: TransactionFilter = {}
): Promise<TransactionWithCategory[]> {
  const db = await getDatabase();
  const conditions: string[] = [];
  const params: (string | number)[] = [];

  if (filter.monthYear && isValidMonthYear(filter.monthYear)) {
    conditions.push(`substr(t.transaction_date, 1, 7) = ?`);
    params.push(filter.monthYear);
  }

  if (filter.type && filter.type !== 'all') {
    conditions.push(`t.type = ?`);
    params.push(filter.type);
  }

  if (typeof filter.categoryId === 'number') {
    conditions.push(`t.category_id = ?`);
    params.push(filter.categoryId);
  }

  const trimmedQuery = filter.searchQuery?.trim();
  if (trimmedQuery) {
    conditions.push(`(lower(t.note) LIKE lower(?) OR lower(c.name) LIKE lower(?))`);
    const likePattern = `%${trimmedQuery}%`;
    params.push(likePattern, likePattern);
  }

  const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
  const limitClause =
    typeof filter.limit === 'number' && filter.limit > 0
      ? `LIMIT ${Math.floor(filter.limit)}`
      : '';

  const sql = `
    SELECT
      t.id,
      t.type,
      t.amount,
      t.category_id,
      t.transaction_date,
      t.note,
      t.created_at,
      t.updated_at,
      c.name AS category_name,
      c.color_key AS category_color_key,
      c.icon_name AS category_icon_name
    FROM transactions t
    INNER JOIN categories c ON c.id = t.category_id
    ${whereClause}
    ORDER BY t.transaction_date DESC, t.id DESC
    ${limitClause}
  `;

  return db.getAllAsync<TransactionWithCategory>(sql, params);
}

export async function getTransactionById(id: number): Promise<TransactionWithCategory | null> {
  const db = await getDatabase();
  return db.getFirstAsync<TransactionWithCategory>(
    `SELECT
      t.id,
      t.type,
      t.amount,
      t.category_id,
      t.transaction_date,
      t.note,
      t.created_at,
      t.updated_at,
      c.name AS category_name,
      c.color_key AS category_color_key,
      c.icon_name AS category_icon_name
    FROM transactions t
    INNER JOIN categories c ON c.id = t.category_id
    WHERE t.id = ?`,
    [id]
  );
}

async function validateTransactionPayload(
  input: NewTransactionInput | UpdateTransactionInput
): Promise<{
  type: 'income' | 'expense';
  amount: number;
  category_id: number;
  transaction_date: string;
  note: string;
}> {
  if (input.type !== 'income' && input.type !== 'expense') {
    throw new Error('Pilih jenis transaksi yang valid.');
  }

  const cleanAmount = Math.round(input.amount);
  if (!Number.isFinite(cleanAmount) || cleanAmount <= 0) {
    throw new Error('Masukkan nominal lebih dari Rp0.');
  }
  if (cleanAmount > 999_999_999_999) {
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

  if (!isValidDateString(input.transaction_date)) {
    throw new Error('Format tanggal transaksi tidak valid (YYYY-MM-DD).');
  }

  const trimmedNote = (input.note ?? '').trim();
  if (trimmedNote.length > 200) {
    throw new Error('Catatan maksimal 200 karakter.');
  }

  return {
    type: input.type,
    amount: cleanAmount,
    category_id: input.category_id,
    transaction_date: input.transaction_date,
    note: trimmedNote,
  };
}

export async function createTransaction(input: NewTransactionInput): Promise<number> {
  const payload = await validateTransactionPayload(input);
  const db = await getDatabase();

  const result = await db.runAsync(
    `INSERT INTO transactions (type, amount, category_id, transaction_date, note)
     VALUES (?, ?, ?, ?, ?)`,
    [payload.type, payload.amount, payload.category_id, payload.transaction_date, payload.note]
  );

  return result.lastInsertRowId;
}

export async function updateTransaction(
  id: number,
  input: UpdateTransactionInput
): Promise<void> {
  const db = await getDatabase();
  const existing = await getTransactionById(id);
  if (!existing) {
    throw new Error('Transaksi tidak ditemukan.');
  }

  const payload = await validateTransactionPayload(input);

  await db.runAsync(
    `UPDATE transactions
     SET type = ?,
         amount = ?,
         category_id = ?,
         transaction_date = ?,
         note = ?,
         updated_at = strftime('%Y-%m-%dT%H:%M:%SZ', 'now')
     WHERE id = ?`,
    [
      payload.type,
      payload.amount,
      payload.category_id,
      payload.transaction_date,
      payload.note,
      id,
    ]
  );
}

export async function deleteTransaction(id: number): Promise<void> {
  const db = await getDatabase();
  await db.runAsync(`DELETE FROM transactions WHERE id = ?`, [id]);
}
