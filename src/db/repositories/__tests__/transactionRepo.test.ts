import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createTransaction, deleteTransaction } from '../transactionRepo';

const mockDb = vi.hoisted(() => ({
  runAsync: vi.fn(),
  getFirstAsync: vi.fn(),
  getAllAsync: vi.fn(),
}));

vi.mock('../../client', () => ({
  getDatabase: vi.fn(async () => mockDb),
}));

vi.mock('../categoryRepo', () => ({
  getCategoryById: vi.fn(async (id: number) =>
    id === 1
      ? {
          id: 1,
          name: 'Makan',
          type: 'expense',
          icon: 'utensils',
          color: 'lime',
          is_default: 0,
          created_at: '',
        }
      : null
  ),
}));

describe('transactionRepo', () => {
  beforeEach(() => {
    mockDb.runAsync.mockReset();
    mockDb.getFirstAsync.mockReset();
    mockDb.getAllAsync.mockReset();
  });

  it('validates amount, category, date, and note before inserting', async () => {
    await expect(
      createTransaction({
        type: 'expense',
        amount: 0,
        category_id: 1,
        transaction_date: '2026-12-06',
        note: 'Tes',
      })
    ).rejects.toThrow('Masukkan nominal lebih dari Rp0.');

    await expect(
      createTransaction({
        type: 'expense',
        amount: 10000,
        category_id: 999,
        transaction_date: '2026-12-06',
        note: 'Tes',
      })
    ).rejects.toThrow('Kategori yang dipilih tidak ditemukan.');

    await expect(
      createTransaction({
        type: 'income',
        amount: 10000,
        category_id: 1,
        transaction_date: '2026-12-06',
        note: 'Tes',
      })
    ).rejects.toThrow('Pilih jenis transaksi yang sesuai dengan kategori.');
  });

  it('inserts valid transaction with trimmed note and deletes by id', async () => {
    mockDb.runAsync.mockResolvedValueOnce({ lastInsertRowId: 42 });

    const id = await createTransaction({
      type: 'expense',
      amount: 25000,
      category_id: 1,
      transaction_date: '2026-12-06',
      note: '  Nasi goreng  ',
    });

    expect(id).toBe(42);
    expect(mockDb.runAsync).toHaveBeenCalledWith(
      expect.stringContaining('INSERT INTO transactions'),
      ['expense', 25000, 1, '2026-12-06', 'Nasi goreng']
    );

    await deleteTransaction(42);
    expect(mockDb.runAsync).toHaveBeenCalledWith(
      'DELETE FROM transactions WHERE id = ?',
      [42]
    );
  });
});
