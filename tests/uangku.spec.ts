import { expect, test, type Page } from '@playwright/test';

async function assertNoHorizontalOverflow(page: Page) {
  const { scrollWidth, innerWidth } = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth: window.innerWidth,
  }));
  expect(scrollWidth).toBeLessThanOrEqual(innerWidth + 1);
}

async function openCategoriesFromHome(page: Page) {
  await page.getByTestId('tab-pengaturan').click();
  await expect(page.getByTestId('settings-screen-title')).toBeVisible();
  await page.getByTestId('settings-manage-categories-btn').click();
  await expect(page.getByTestId('category-name-input')).toBeVisible();
}

async function createCategoriesViaUI(
  page: Page,
  items: Array<{ type: 'expense' | 'income'; name: string; colorKey?: string }>
) {
  await openCategoriesFromHome(page);

  for (const item of items) {
    if (item.type === 'income') {
      await page.getByTestId('cat-tab-income').click();
    } else {
      await page.getByTestId('cat-tab-expense').click();
    }
    await page.getByTestId('category-name-input').fill(item.name);
    if (item.colorKey) {
      await page.getByTestId(`color-swatch-${item.colorKey}`).click();
    }
    await page.getByTestId('save-category-btn').click();
    await expect(page.getByTestId('category-info-banner')).toContainText(
      'Kategori baru berhasil ditambahkan.'
    );
  }

  await page.goBack();
  await expect(page.getByTestId('settings-screen-title')).toBeVisible();
  await page.getByTestId('tab-beranda').click();
  await expect(page.getByTestId('home-header-title')).toBeVisible();
}

async function recordTransaction(
  page: Page,
  options: {
    type: 'expense' | 'income';
    amount: number;
    categoryName: string;
    note?: string;
  }
) {
  await page.getByTestId('home-add-transaction-btn').click();
  await page
    .getByTestId(
      options.type === 'income' ? 'type-tab-income' : 'type-tab-expense'
    )
    .click();

  await page.getByTestId('open-category-modal-btn').click();
  await page
    .locator('[data-testid^="category-chip-"]', {
      hasText: options.categoryName,
    })
    .click();

  await page
    .getByTestId('transaction-amount-input')
    .fill(String(options.amount));

  if (options.note !== undefined) {
    await page.getByTestId('transaction-note-input').fill(options.note);
  }

  await page.getByTestId('save-transaction-btn').click();
  await expect(page.getByTestId('home-header-title')).toBeVisible();
}

function getLocalTodayString(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

test.describe('Uangku End-to-End Verification', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
    await page.evaluate(() => window.localStorage.clear());
    await page.reload();
  });

  test('Beranda awal bersih (0 kategori), 5 tab navigasi, kartu saldo, grafik, dan bebas horizontal overflow', async ({
    page,
  }) => {
    await expect(page.getByTestId('home-header-title')).toHaveText('Uangku');
    await expect(page.getByTestId('balance-summary-card')).toBeVisible();
    await expect(page.getByTestId('total-balance-amount')).toHaveText('Rp0');
    await expect(page.getByTestId('total-savings-amount')).toContainText('Rp0');
    await expect(page.getByTestId('monthly-income-amount')).toHaveText('+Rp0');
    await expect(page.getByTestId('monthly-expense-amount')).toHaveText('Rp0');

    await expect(page.getByTestId('home-shortcut-savings')).toBeVisible();
    await expect(page.getByTestId('home-shortcut-recurring')).toBeVisible();
    await expect(page.getByTestId('category-donut-chart')).toBeVisible();
    await expect(page.getByTestId('monthly-trend-chart')).toBeVisible();
    await expect(page.getByTestId('home-empty-transactions')).toBeVisible();

    const initialMonth = await page
      .getByTestId('month-selector-label')
      .textContent();
    await page.getByTestId('month-prev-btn').click();
    const prevMonth = await page
      .getByTestId('month-selector-label')
      .textContent();
    expect(prevMonth).not.toBe(initialMonth);

    await page.getByTestId('month-next-btn').click();
    await expect(page.getByTestId('month-selector-label')).toHaveText(
      initialMonth ?? ''
    );

    await expect(page.getByTestId('tab-beranda')).toBeVisible();
    await expect(page.getByTestId('tab-riwayat')).toBeVisible();
    await expect(page.getByTestId('tab-tabungan')).toBeVisible();
    await expect(page.getByTestId('tab-anggaran')).toBeVisible();
    await expect(page.getByTestId('tab-pengaturan')).toBeVisible();

    await assertNoHorizontalOverflow(page);
  });

  test('0 Kategori & CRUD Kategori Buatan Pengguna: prompt kosong di Form Transaksi & Anggaran, buat, ubah, dan hapus kategori', async ({
    page,
  }) => {
    // 1. Form Transaksi menampilkan empty-categories-card saat 0 kategori
    await page.getByTestId('home-add-transaction-btn').click();
    await expect(page.getByTestId('empty-categories-card')).toBeVisible();
    await expect(page.getByTestId('go-create-category-btn')).toBeVisible();

    await page.getByTestId('type-tab-income').click();
    await expect(page.getByTestId('empty-categories-card')).toBeVisible();

    // Navigasi ke /categories lewat CTA form transaksi
    await page.getByTestId('type-tab-expense').click();
    await page.getByTestId('go-create-category-btn').click();

    // 2. Halaman Kelola Kategori awal bersih memiliki 0 kategori
    await expect(page.getByTestId('empty-categories-view')).toBeVisible();
    await page.getByTestId('cat-tab-income').click();
    await expect(page.getByTestId('empty-categories-view')).toBeVisible();
    await page.getByTestId('cat-tab-expense').click();
    await assertNoHorizontalOverflow(page);

    // 3. Buat kategori baru
    await page.getByTestId('category-name-input').fill('Langganan Internet');
    await page.getByTestId('color-swatch-teal').click();
    await page.getByTestId('save-category-btn').click();

    await expect(page.getByTestId('category-info-banner')).toContainText(
      'Kategori baru berhasil ditambahkan.'
    );
    await expect(page.getByText('Langganan Internet')).toBeVisible();

    // 4. Ubah nama kategori
    await page.locator('[data-testid^="edit-category-"]').first().click();
    await page.getByTestId('category-name-input').fill('WiFi Rumah');
    await page.getByTestId('save-category-btn').click();
    await expect(page.getByTestId('category-info-banner')).toContainText(
      'Kategori berhasil diperbarui.'
    );
    await expect(page.getByText('WiFi Rumah')).toBeVisible();

    // 5. Hapus kategori (tidak ada kunci kategori bawaan)
    await page.locator('[data-testid^="delete-category-"]').first().click();
    await expect(page.getByTestId('category-info-banner')).toContainText(
      'berhasil dihapus'
    );
    await expect(page.getByTestId('empty-categories-view')).toBeVisible();

    // 6. Kembali ke Beranda lalu cek Tab Anggaran saat 0 kategori pengeluaran
    await page.goBack();
    await expect(page.getByTestId('empty-categories-card')).toBeVisible();
    await page.getByTestId('cancel-transaction-btn').click();

    await page.getByTestId('tab-anggaran').click();
    await expect(page.getByTestId('empty-budgets-view')).toBeVisible();
    await expect(page.getByTestId('budget-go-categories-btn')).toBeVisible();

    // Cek juga prompt di dalam modal tambah anggaran
    await page.getByTestId('open-add-budget-btn').click();
    await expect(page.getByTestId('budget-go-categories-btn')).toBeVisible();
    await page.getByTestId('budget-go-categories-btn').click();
    await expect(page.getByTestId('empty-categories-view')).toBeVisible();
  });

  test('Input Enhancements (DatePicker & NumericCurrencyInput), Transaksi CRUD, dan Interaktivitas Grafik Donat & Tren', async ({
    page,
  }) => {
    await createCategoriesViaUI(page, [
      { type: 'expense', name: 'Makanan', colorKey: 'amber' },
      { type: 'expense', name: 'Transportasi', colorKey: 'cobalt' },
      { type: 'income', name: 'Gaji', colorKey: 'green' },
    ]);

    const todayStr = getLocalTodayString();

    // Buka Form Transaksi dan uji validasi + NumericCurrencyInput + DatePickerField
    await page.getByTestId('home-add-transaction-btn').click();
    await assertNoHorizontalOverflow(page);

    // AC-02: Menolak penyimpanan jika nominal 0
    await page.getByTestId('save-transaction-btn').click();
    await expect(page.getByTestId('transaction-form-error')).toContainText(
      'Masukkan nominal lebih dari Rp0.'
    );

    // Quick amount chips + clear button pada NumericCurrencyInput
    await page.getByTestId('transaction-amount-input-quick-10000').click();
    await expect(page.getByTestId('transaction-amount-input')).toHaveValue(
      '10.000'
    );
    await page.getByTestId('transaction-amount-input-quick-25000').click();
    await expect(page.getByTestId('transaction-amount-input')).toHaveValue(
      '35.000'
    );
    await page.getByTestId('transaction-amount-input-clear').click();
    await expect(page.getByTestId('transaction-amount-input')).toHaveValue('');

    // DatePickerField quick chips & modal kalender
    await page.getByTestId('transaction-date-picker-yesterday-chip').click();
    await page.getByTestId('transaction-date-picker-today-chip').click();
    await page.getByTestId('transaction-date-picker').click();
    await expect(
      page.getByTestId('transaction-date-picker-modal')
    ).toBeVisible();
    await expect(
      page.getByTestId('transaction-date-picker-month-label')
    ).toBeVisible();
    await page.getByTestId(`transaction-date-picker-day-${todayStr}`).click();
    await expect(
      page.getByTestId('transaction-date-picker-modal')
    ).not.toBeVisible();

    // AC-01: Simpan Pemasukan Rp2.500.000
    await page.getByTestId('type-tab-income').click();
    await page.getByTestId('transaction-amount-input').fill('2500000');
    await expect(page.getByTestId('transaction-amount-input')).toHaveValue(
      '2.500.000'
    );
    await page
      .getByTestId('transaction-note-input')
      .fill('Gaji bulanan utama');
    await page.getByTestId('save-transaction-btn').click();

    await expect(page.getByTestId('total-balance-amount')).toHaveText(
      'Rp2.500.000'
    );
    await expect(page.getByTestId('monthly-income-amount')).toHaveText(
      '+Rp2.500.000'
    );

    // Tambah Pengeluaran 1: Makanan Rp60.000
    await recordTransaction(page, {
      type: 'expense',
      amount: 60000,
      categoryName: 'Makanan',
      note: 'Makan siang warteg',
    });

    // Tambah Pengeluaran 2: Transportasi Rp40.000
    await recordTransaction(page, {
      type: 'expense',
      amount: 40000,
      categoryName: 'Transportasi',
      note: 'Ojek online',
    });

    await expect(page.getByTestId('total-balance-amount')).toHaveText(
      'Rp2.400.000'
    );
    await expect(page.getByTestId('monthly-expense-amount')).toHaveText(
      'Rp100.000'
    );

    // Verifikasi MonthlyTrendChart
    await expect(page.getByTestId('monthly-trend-chart')).toBeVisible();
    await expect(page.getByTestId('trend-selected-income')).toHaveText(
      'Rp2.500.000'
    );
    await expect(page.getByTestId('trend-selected-expense')).toHaveText(
      'Rp100.000'
    );
    await expect(page.getByTestId('trend-selected-net')).toHaveText(
      '+Rp2.400.000'
    );

    // Verifikasi CategoryDonutChart interactive legend tap & reset
    await expect(page.getByTestId('donut-center-amount')).toHaveText(
      'Rp100.000'
    );
    const makananLegend = page.locator('[data-testid^="donut-legend-"]', {
      hasText: 'Makanan',
    });
    await makananLegend.click();
    await expect(page.getByTestId('donut-center-amount')).toHaveText(
      'Rp60.000'
    );
    await expect(page.getByTestId('donut-center-sub')).toHaveText('60%');
    await expect(page.getByTestId('donut-reset-selection')).toBeVisible();

    // Tap legend yang sama lagi -> reset ke total
    await makananLegend.click();
    await expect(page.getByTestId('donut-center-amount')).toHaveText(
      'Rp100.000'
    );

    // AC-04: Edit Pengeluaran Makanan dari Rp60.000 menjadi Rp75.000
    await page
      .locator('[data-testid^="transaction-row-"]', {
        hasText: 'Makan siang warteg',
      })
      .click();
    await page.getByTestId('edit-transaction-amount-input').fill('75000');
    await page.getByTestId('update-transaction-btn').click();

    await expect(page.getByTestId('total-balance-amount')).toHaveText(
      'Rp2.385.000'
    );
    await expect(page.getByTestId('monthly-expense-amount')).toHaveText(
      'Rp115.000'
    );

    // AC-04: Hapus Pengeluaran Makanan Rp75.000 -> saldo kembali ke Rp2.460.000
    await page
      .locator('[data-testid^="transaction-row-"]', {
        hasText: 'Makan siang warteg',
      })
      .click();
    await page.getByTestId('delete-transaction-btn').click();
    await expect(page.getByTestId('delete-confirm-box')).toBeVisible();
    await page.getByTestId('confirm-delete-transaction-btn').click();

    await expect(page.getByTestId('total-balance-amount')).toHaveText(
      'Rp2.460.000'
    );
    await expect(page.getByTestId('monthly-expense-amount')).toHaveText(
      'Rp40.000'
    );
  });

  test('Riwayat transaksi: pencarian kata kunci, filter tipe, dan filter kategori (FR-HIS-01..03)', async ({
    page,
  }) => {
    await createCategoriesViaUI(page, [
      { type: 'income', name: 'Gaji', colorKey: 'green' },
      { type: 'expense', name: 'Makanan', colorKey: 'amber' },
      { type: 'expense', name: 'Transportasi', colorKey: 'cobalt' },
    ]);

    await recordTransaction(page, {
      type: 'income',
      amount: 3000000,
      categoryName: 'Gaji',
      note: 'Gaji kantor',
    });
    await recordTransaction(page, {
      type: 'expense',
      amount: 45000,
      categoryName: 'Makanan',
      note: 'Nasi Padang',
    });
    await recordTransaction(page, {
      type: 'expense',
      amount: 20000,
      categoryName: 'Transportasi',
      note: 'Bensin motor',
    });

    await page.getByTestId('tab-riwayat').click();
    await expect(page.getByTestId('history-screen-title')).toBeVisible();
    await expect(page.getByTestId('history-results-count')).toContainText(
      '3 transaksi ditemukan'
    );
    await assertNoHorizontalOverflow(page);

    const historyList = page.getByTestId('history-transaction-list');

    // Filter Tipe: Pengeluaran saja
    await page.getByTestId('filter-type-expense').click();
    await expect(page.getByTestId('history-results-count')).toContainText(
      '2 transaksi ditemukan'
    );
    await expect(
      historyList.locator('[data-testid^="history-item-"]', {
        hasText: 'Nasi Padang',
      })
    ).toBeVisible();
    await expect(
      historyList.locator('[data-testid^="history-item-"]', {
        hasText: 'Bensin motor',
      })
    ).toBeVisible();
    await expect(
      historyList.locator('[data-testid^="history-item-"]', {
        hasText: 'Gaji kantor',
      })
    ).not.toBeVisible();

    // Filter Tipe: Pemasukan saja
    await page.getByTestId('filter-type-income').click();
    await expect(page.getByTestId('history-results-count')).toContainText(
      '1 transaksi ditemukan'
    );
    await expect(
      historyList.locator('[data-testid^="history-item-"]', {
        hasText: 'Gaji kantor',
      })
    ).toBeVisible();
    await expect(
      historyList.locator('[data-testid^="history-item-"]', {
        hasText: 'Nasi Padang',
      })
    ).not.toBeVisible();

    // Filter Kategori: Transportasi saja (atau Semua -> Transportasi)
    await page.getByTestId('filter-type-all').click();
    await page
      .locator('[data-testid^="filter-cat-"]', { hasText: 'Transportasi' })
      .click();
    await expect(page.getByTestId('history-results-count')).toContainText(
      '1 transaksi ditemukan'
    );
    await expect(
      historyList.locator('[data-testid^="history-item-"]', {
        hasText: 'Bensin motor',
      })
    ).toBeVisible();
    await page.getByTestId('filter-cat-all').click();

    // Pencarian Kata Kunci
    await page.getByTestId('history-search-input').fill('Padang');
    await expect(page.getByTestId('history-results-count')).toContainText(
      '1 transaksi ditemukan'
    );
    await expect(
      historyList.locator('[data-testid^="history-item-"]', {
        hasText: 'Nasi Padang',
      })
    ).toBeVisible();
    await expect(
      historyList.locator('[data-testid^="history-item-"]', {
        hasText: 'Bensin motor',
      })
    ).not.toBeVisible();

    // Hapus kata kunci pencarian
    await page.getByTestId('history-clear-search-btn').click();
    await expect(page.getByTestId('history-results-count')).toContainText(
      '3 transaksi ditemukan'
    );
  });

  test('Anggaran bulanan & siklus 3 status: Aman, Hampir Habis, dan Melebihi Anggaran (AC-03, FR-BDG-01..03)', async ({
    page,
  }) => {
    await createCategoriesViaUI(page, [
      { type: 'expense', name: 'Makanan', colorKey: 'amber' },
    ]);

    // 1. Buka Tab Anggaran
    await page.getByTestId('tab-anggaran').click();
    await expect(page.getByTestId('budget-screen-title')).toBeVisible();
    await expect(page.getByTestId('empty-budgets-view')).toBeVisible();
    await assertNoHorizontalOverflow(page);

    // 2. Tetapkan Batas Anggaran: Makanan Rp500.000
    await page.getByTestId('open-add-budget-btn').click();
    await page
      .locator('[data-testid^="budget-select-cat-"]', { hasText: 'Makanan' })
      .click();
    await page.getByTestId('budget-limit-input').fill('500000');
    await page.getByTestId('save-budget-btn').click();

    // Status 1: Aman (< 80%)
    await expect(page.getByTestId('total-budget-limit')).toHaveText('Rp500.000');
    await expect(
      page.locator('[data-testid^="budget-status-badge-"]').first()
    ).toHaveText('Aman');

    // 3. Catat Pengeluaran Makanan Rp400.000 (80% -> Status: Hampir Habis)
    await page.getByTestId('tab-beranda').click();
    await recordTransaction(page, {
      type: 'expense',
      amount: 400000,
      categoryName: 'Makanan',
      note: 'Belanja makan 80%',
    });

    await page.getByTestId('tab-anggaran').click();
    await expect(
      page.locator('[data-testid^="budget-status-badge-"]').first()
    ).toHaveText('Hampir Habis');

    // 4. Catat Pengeluaran Makanan Tambahan Rp150.000 (110% -> Status: Melebihi Anggaran)
    await page.getByTestId('tab-beranda').click();
    await recordTransaction(page, {
      type: 'expense',
      amount: 150000,
      categoryName: 'Makanan',
      note: 'Makan lebih 110%',
    });

    await page.getByTestId('tab-anggaran').click();
    await expect(
      page.locator('[data-testid^="budget-status-badge-"]').first()
    ).toHaveText('Melebihi Anggaran');
    await expect(
      page.locator('[data-testid^="budget-overamount-"]').first()
    ).toContainText('Lebih Rp50.000');

    // 5. Ubah Batas Anggaran menjadi Rp1.000.000 -> Status kembali Aman
    await page.locator('[data-testid^="budget-card-"]').first().click();
    await page.getByTestId('budget-limit-input').fill('1000000');
    await page.getByTestId('save-budget-btn').click();

    await expect(
      page.locator('[data-testid^="budget-status-badge-"]').first()
    ).toHaveText('Aman');
    await expect(page.getByTestId('total-budget-limit')).toHaveText(
      'Rp1.000.000'
    );

    // 6. Hapus Anggaran
    await page.locator('[data-testid^="budget-card-"]').first().click();
    await page.getByTestId('delete-budget-btn').click();
    await expect(page.getByTestId('budget-confirm-delete-box')).toBeVisible();
    await page.getByTestId('confirm-delete-budget-btn').click();

    await expect(page.getByTestId('empty-budgets-view')).toBeVisible();
  });

  test('Tabungan (Saving Goals Dual Mode): Potong Saldo Utama vs Pelacak Terpisah', async ({
    page,
  }) => {
    await createCategoriesViaUI(page, [
      { type: 'income', name: 'Gaji', colorKey: 'green' },
    ]);

    // Saldo awal utama Rp1.000.000
    await recordTransaction(page, {
      type: 'income',
      amount: 1000000,
      categoryName: 'Gaji',
      note: 'Modal tabungan',
    });
    await expect(page.getByTestId('total-balance-amount')).toHaveText(
      'Rp1.000.000'
    );

    // Navigasi ke Tab Tabungan
    await page.getByTestId('tab-tabungan').click();
    await expect(page.getByTestId('savings-header-title')).toHaveText(
      'Tabungan'
    );
    await expect(page.getByTestId('empty-savings-view')).toBeVisible();
    await assertNoHorizontalOverflow(page);

    // 1. Buat Goal Mode "Potong Saldo Utama"
    await page.getByTestId('add-savings-goal-btn').click();
    await expect(page.getByTestId('savings-goal-modal')).toBeVisible();
    await page.getByTestId('savings-name-input').fill('Dana Darurat');
    await page.getByTestId('savings-target-input').fill('500000');
    await page.getByTestId('savings-mode-affect').click();
    await page.getByTestId('save-savings-goal-btn').click();

    const goal1Card = page.locator('[data-testid^="savings-goal-card-"]', {
      hasText: 'Dana Darurat',
    });
    await expect(goal1Card).toBeVisible();

    // Setor Rp200.000 (memotong saldo utama)
    await goal1Card.locator('[data-testid^="savings-deposit-btn-"]').click();
    await expect(page.getByTestId('savings-entry-modal')).toBeVisible();
    await page.getByTestId('savings-entry-amount-input').fill('200000');
    await page.getByTestId('submit-savings-entry-btn').click();

    await expect(page.getByTestId('savings-total-amount')).toHaveText(
      'Rp200.000'
    );
    await expect(
      goal1Card.locator('[data-testid^="savings-goal-percent-"]')
    ).toHaveText('40%');

    // Cek Beranda: total-balance-amount turun menjadi Rp800.000 & total-savings-amount Rp200.000
    await page.getByTestId('tab-beranda').click();
    await expect(page.getByTestId('total-balance-amount')).toHaveText(
      'Rp800.000'
    );
    await expect(page.getByTestId('total-savings-amount')).toContainText(
      'Rp200.000'
    );

    // Tarik Rp50.000 dari Goal 1 -> kembali ke Saldo Utama
    await page.getByTestId('tab-tabungan').click();
    await goal1Card.locator('[data-testid^="savings-withdraw-btn-"]').click();
    await page.getByTestId('savings-entry-amount-input').fill('50000');
    await page.getByTestId('submit-savings-entry-btn').click();

    await expect(page.getByTestId('savings-total-amount')).toHaveText(
      'Rp150.000'
    );
    await page.getByTestId('tab-beranda').click();
    await expect(page.getByTestId('total-balance-amount')).toHaveText(
      'Rp850.000'
    );
    await expect(page.getByTestId('total-savings-amount')).toContainText(
      'Rp150.000'
    );

    // 2. Buat Goal Mode "Pelacak Terpisah"
    await page.getByTestId('tab-tabungan').click();
    await page.getByTestId('add-savings-goal-btn').click();
    await page.getByTestId('savings-name-input').fill('Celengan Liburan');
    await page.getByTestId('savings-target-input').fill('300000');
    await page.getByTestId('savings-mode-separate').click();
    await page.getByTestId('save-savings-goal-btn').click();

    const goal2Card = page.locator('[data-testid^="savings-goal-card-"]', {
      hasText: 'Celengan Liburan',
    });
    await expect(goal2Card).toBeVisible();

    // Setor Rp100.000 (switch OFF otomatis untuk Pelacak Terpisah)
    await goal2Card.locator('[data-testid^="savings-deposit-btn-"]').click();
    const affectCheckbox = page
      .getByTestId('savings-entry-affect-switch')
      .locator('input[type="checkbox"]');
    await expect(affectCheckbox).not.toBeChecked();
    await page.getByTestId('savings-entry-amount-input').fill('100000');
    await page.getByTestId('submit-savings-entry-btn').click();

    await expect(page.getByTestId('savings-total-amount')).toHaveText(
      'Rp250.000'
    );

    // Uji juga setor ke Goal 1 dengan switch dimatikan manual -> Saldo Utama tetap tidak berubah
    await goal1Card.locator('[data-testid^="savings-deposit-btn-"]').click();
    await expect(affectCheckbox).toBeChecked();
    await page.getByTestId('savings-entry-affect-switch').click();
    await expect(affectCheckbox).not.toBeChecked();
    await page.getByTestId('savings-entry-amount-input').fill('25000');
    await page.getByTestId('submit-savings-entry-btn').click();

    await expect(page.getByTestId('savings-total-amount')).toHaveText(
      'Rp275.000'
    );

    // Beranda: total-balance-amount tetap Rp850.000, sedangkan total-savings-amount Rp275.000
    await page.getByTestId('tab-beranda').click();
    await expect(page.getByTestId('total-balance-amount')).toHaveText(
      'Rp850.000'
    );
    await expect(page.getByTestId('total-savings-amount')).toContainText(
      'Rp275.000'
    );
  });

  test('Transaksi Berulang: buat jadwal jatuh tempo, konfirmasi catat di Beranda, dan lewati jadwal', async ({
    page,
  }) => {
    await createCategoriesViaUI(page, [
      { type: 'income', name: 'Gaji', colorKey: 'green' },
      { type: 'expense', name: 'Tagihan', colorKey: 'terracotta' },
    ]);

    // Catat pemasukan awal Rp1.000.000
    await recordTransaction(page, {
      type: 'income',
      amount: 1000000,
      categoryName: 'Gaji',
      note: 'Saldo awal berulang',
    });

    // 1. Navigasi ke /recurring dari Pengaturan
    await page.getByTestId('tab-pengaturan').click();
    await page.getByTestId('settings-recurring-btn').click();
    await expect(page.getByTestId('empty-recurring-view')).toBeVisible();
    await assertNoHorizontalOverflow(page);

    // 2. Buat jadwal pengeluaran jatuh tempo hari ini: Internet Fiber Rp150.000
    await page.getByTestId('add-recurring-btn').click();
    await expect(page.getByTestId('recurring-modal')).toBeVisible();
    await page.getByTestId('recurring-type-expense').click();
    await page.getByTestId('recurring-title-input').fill('Internet Fiber');
    await page.getByTestId('recurring-amount-input').fill('150000');
    await page
      .locator('[data-testid^="recurring-cat-"]', { hasText: 'Tagihan' })
      .click();
    await page.getByTestId('recurring-freq-monthly').click();
    await page.getByTestId('save-recurring-btn').click();

    await expect(
      page.locator('[data-testid^="recurring-card-"]', {
        hasText: 'Internet Fiber',
      })
    ).toBeVisible();
    await expect(page.getByTestId('recurring-due-banner')).toBeVisible();

    // Kembali ke Beranda
    await page.goBack();
    await expect(page.getByTestId('settings-screen-title')).toBeVisible();
    await page.getByTestId('tab-beranda').click();

    // 3. Verifikasi recurring-due-banner muncul di Beranda dan konfirmasi catat
    await expect(page.getByTestId('recurring-due-banner')).toBeVisible();
    await expect(page.getByTestId('recurring-due-count-badge')).toHaveText('1');
    await page
      .locator('[data-testid^="recurring-confirm-btn-"]')
      .first()
      .click();

    // Banner hilang, saldo berkurang menjadi Rp850.000, pengeluaran menjadi Rp150.000
    await expect(page.getByTestId('recurring-due-banner')).not.toBeVisible();
    await expect(page.getByTestId('total-balance-amount')).toHaveText(
      'Rp850.000'
    );
    await expect(page.getByTestId('monthly-expense-amount')).toHaveText(
      'Rp150.000'
    );
    await expect(
      page
        .locator('[data-testid^="transaction-row-"]', {
          hasText: 'Internet Fiber',
        })
        .first()
    ).toBeVisible();

    // 4. Navigasi ke /recurring dari shortcut Beranda dan uji lewati jadwal (skip)
    await page.getByTestId('home-shortcut-recurring').click();
    await page.getByTestId('add-recurring-btn').click();
    await page.getByTestId('recurring-type-expense').click();
    await page.getByTestId('recurring-title-input').fill('Langganan Musik');
    await page.getByTestId('recurring-amount-input').fill('50000');
    await page
      .locator('[data-testid^="recurring-cat-"]', { hasText: 'Tagihan' })
      .click();
    await page.getByTestId('recurring-freq-monthly').click();
    await page.getByTestId('save-recurring-btn').click();

    await page.goBack();
    await expect(page.getByTestId('recurring-due-banner')).toBeVisible();
    await expect(
      page.locator('[data-testid^="recurring-due-item-"]', {
        hasText: 'Langganan Musik',
      })
    ).toBeVisible();

    await page.locator('[data-testid^="recurring-skip-btn-"]').first().click();

    // Banner hilang dan saldo tetap Rp850.000 (tidak ada transaksi baru dibuat)
    await expect(page.getByTestId('recurring-due-banner')).not.toBeVisible();
    await expect(page.getByTestId('total-balance-amount')).toHaveText(
      'Rp850.000'
    );
    await expect(page.getByTestId('monthly-expense-amount')).toHaveText(
      'Rp150.000'
    );
  });

  test('Pengaturan: pergantian tema dan ekspor CSV & PDF (FR-THM-01, FR-EXP-01..02)', async ({
    page,
  }) => {
    await page.getByTestId('tab-pengaturan').click();
    await expect(page.getByTestId('settings-screen-title')).toBeVisible();
    await assertNoHorizontalOverflow(page);

    // 1. Pergantian Tema ke Gelap & Terang
    await page.getByTestId('theme-option-dark').click();
    await expect(page.getByTestId('settings-screen-title')).toBeVisible();
    await page.getByTestId('theme-option-light').click();
    await expect(page.getByTestId('settings-screen-title')).toBeVisible();

    // 2. Ekspor Laporan CSV
    await page.getByTestId('export-csv-btn').click();
    await expect(page.getByTestId('settings-status-banner')).toContainText(
      'Laporan CSV berhasil diekspor'
    );

    // 3. Ekspor Laporan PDF
    await page.getByTestId('export-pdf-btn').click();
    await expect(page.getByTestId('settings-status-banner')).toContainText(
      'Laporan'
    );
  });

  test('Keamanan PIN: aktivasi kunci PIN, proteksi layar kunci, dan verifikasi PIN salah/benar (AC-06, FR-AUTH-01..03)', async ({
    page,
  }) => {
    await page.getByTestId('tab-pengaturan').click();

    // 1. Aktifkan Kunci PIN
    await page.getByTestId('pin-lock-switch').click();

    // 2. Masukkan PIN 1234
    await page.getByTestId('pin-key-1').click();
    await page.getByTestId('pin-key-2').click();
    await page.getByTestId('pin-key-3').click();
    await page.getByTestId('pin-key-4').click();

    await expect(page.getByTestId('settings-status-banner')).toContainText(
      'Kunci PIN berhasil diaktifkan'
    );

    // 3. Kunci Aplikasi sekarang
    await page.getByTestId('lock-now-btn').click();
    await expect(page.getByTestId('lock-screen')).toBeVisible();

    // 4. Masukkan PIN Salah (1111)
    await page.getByTestId('pin-key-1').click();
    await page.getByTestId('pin-key-1').click();
    await page.getByTestId('pin-key-1').click();
    await page.getByTestId('pin-key-1').click();
    await expect(page.getByTestId('app-lock-keypad-error')).toContainText(
      'PIN salah'
    );
    await expect(page.getByTestId('lock-screen')).toBeVisible();

    // 5. Masukkan PIN Benar (1234) untuk membuka kunci
    await page.getByTestId('pin-key-1').click();
    await page.getByTestId('pin-key-2').click();
    await page.getByTestId('pin-key-3').click();
    await page.getByTestId('pin-key-4').click();

    await expect(page.getByTestId('tab-beranda')).toBeVisible();
    await page.getByTestId('tab-pengaturan').click();
    await expect(page.getByTestId('settings-screen-title')).toBeVisible();
  });
});
