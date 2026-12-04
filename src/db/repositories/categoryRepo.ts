import { getDatabase } from '../client';
import { CATEGORY_COLOR_KEYS } from '../../theme/colors';
import type {
  Category,
  CategoryWithCount,
  NewCategoryInput,
  TransactionType,
  UpdateCategoryInput,
} from '../../types/models';

export async function getCategories(type?: TransactionType): Promise<CategoryWithCount[]> {
  const db = await getDatabase();

  if (type) {
    return db.getAllAsync<CategoryWithCount>(
      `SELECT
        c.id,
        c.name,
        c.type,
        c.color_key,
        c.icon_name,
        c.is_default,
        c.created_at,
        COUNT(t.id) AS transaction_count
      FROM categories c
      LEFT JOIN transactions t ON t.category_id = c.id
      WHERE c.type = ?
      GROUP BY c.id
      ORDER BY c.name ASC`,
      [type]
    );
  }

  return db.getAllAsync<CategoryWithCount>(
    `SELECT
      c.id,
      c.name,
      c.type,
      c.color_key,
      c.icon_name,
      c.is_default,
      c.created_at,
      COUNT(t.id) AS transaction_count
    FROM categories c
    LEFT JOIN transactions t ON t.category_id = c.id
    GROUP BY c.id
    ORDER BY c.type ASC, c.name ASC`
  );
}

export async function getCategoryById(id: number): Promise<Category | null> {
  const db = await getDatabase();
  return db.getFirstAsync<Category>(
    `SELECT id, name, type, color_key, icon_name, is_default, created_at
     FROM categories
     WHERE id = ?`,
    [id]
  );
}

export async function createCategory(input: NewCategoryInput): Promise<Category> {
  const trimmedName = input.name.trim();
  if (!trimmedName || trimmedName.length > 40) {
    throw new Error('Nama kategori wajib diisi (maksimal 40 karakter).');
  }
  if (input.type !== 'income' && input.type !== 'expense') {
    throw new Error('Tipe kategori tidak valid.');
  }
  if (!CATEGORY_COLOR_KEYS.includes(input.color_key)) {
    throw new Error('Pilih warna kategori yang tersedia.');
  }

  const db = await getDatabase();
  const duplicate = await db.getFirstAsync<{ id: number }>(
    `SELECT id FROM categories WHERE lower(name) = lower(?) AND type = ?`,
    [trimmedName, input.type]
  );
  if (duplicate) {
    throw new Error('Nama kategori sudah digunakan pada jenis transaksi ini.');
  }

  const iconName = input.icon_name.trim() || 'tag';
  const result = await db.runAsync(
    `INSERT INTO categories (name, type, color_key, icon_name, is_default)
     VALUES (?, ?, ?, ?, 0)`,
    [trimmedName, input.type, input.color_key, iconName]
  );

  const created = await getCategoryById(result.lastInsertRowId);
  if (!created) {
    throw new Error('Gagal membaca kategori yang baru dibuat.');
  }
  return created;
}

export async function updateCategory(id: number, input: UpdateCategoryInput): Promise<void> {
  const db = await getDatabase();
  const existing = await getCategoryById(id);
  if (!existing) {
    throw new Error('Kategori tidak ditemukan.');
  }

  const nextName = input.name !== undefined ? input.name.trim() : existing.name;
  if (!nextName || nextName.length > 40) {
    throw new Error('Nama kategori wajib diisi (maksimal 40 karakter).');
  }

  const nextColor = input.color_key ?? existing.color_key;
  if (!CATEGORY_COLOR_KEYS.includes(nextColor)) {
    throw new Error('Pilih warna kategori yang tersedia.');
  }

  const nextIcon = input.icon_name !== undefined ? input.icon_name.trim() || 'tag' : existing.icon_name;

  const duplicate = await db.getFirstAsync<{ id: number }>(
    `SELECT id FROM categories WHERE lower(name) = lower(?) AND type = ? AND id != ?`,
    [nextName, existing.type, id]
  );
  if (duplicate) {
    throw new Error('Nama kategori sudah digunakan pada jenis transaksi ini.');
  }

  await db.runAsync(
    `UPDATE categories
     SET name = ?, color_key = ?, icon_name = ?
     WHERE id = ?`,
    [nextName, nextColor, nextIcon, id]
  );
}

export async function deleteCategory(id: number): Promise<void> {
  const db = await getDatabase();
  const existing = await getCategoryById(id);
  if (!existing) {
    throw new Error('Kategori tidak ditemukan.');
  }

  const usage = await db.getFirstAsync<{ cnt: number }>(
    `SELECT COUNT(*) AS cnt FROM transactions WHERE category_id = ?`,
    [id]
  );
  if ((usage?.cnt ?? 0) > 0) {
    throw new Error(
      `Kategori "${existing.name}" masih digunakan oleh ${usage?.cnt} transaksi dan tidak dapat dihapus.`
    );
  }

  const recurringUsage = await db.getFirstAsync<{ cnt: number }>(
    `SELECT COUNT(*) AS cnt FROM recurring_transactions WHERE category_id = ?`,
    [id]
  );
  if ((recurringUsage?.cnt ?? 0) > 0) {
    throw new Error(
      `Kategori "${existing.name}" masih digunakan oleh ${recurringUsage?.cnt} transaksi berulang dan tidak dapat dihapus.`
    );
  }

  await db.runAsync(`DELETE FROM categories WHERE id = ?`, [id]);
}
