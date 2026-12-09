import { Platform } from 'react-native';
import * as Print from 'expo-print';
import { shareAsync, isAvailableAsync } from 'expo-sharing';
import { File, Paths } from 'expo-file-system';
import { getMonthlySummary } from '../db/repositories/reportRepo';
import { getTransactions } from '../db/repositories/transactionRepo';
import { formatRupiah } from './currency';
import { formatFullDateId, formatMonthYearLabel } from './date';
import { runWithoutAutoLock } from './systemDialogGuard';

export function escapeHtml(str: string): string {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function escapeCsvCell(value: string): string {
  const safeValue = String(value ?? '');
  const neutralized = /^[\s\t\r\n]*[=+\-@]|^[\t\r\n]/.test(safeValue)
    ? `'${safeValue}`
    : safeValue;
  return `"${neutralized.replace(/"/g, '""')}"`;
}

export async function exportMonthlyReportCsv(monthYear: string): Promise<string> {
  const [summary, transactions] = await Promise.all([
    getMonthlySummary(monthYear),
    getTransactions({ monthYear }),
  ]);

  const label = formatMonthYearLabel(monthYear);
  const rows: string[] = [
    `"LAPORAN KEUANGAN BULANAN - UANGKU"`,
    `"Periode:",${escapeCsvCell(label)}`,
    `"Total Pemasukan:","${summary.monthly_income}"`,
    `"Total Pengeluaran:","${summary.monthly_expense}"`,
    `"Selisih Bersih:","${summary.monthly_net}"`,
    ``,
    `"No","Tanggal","Jenis","Kategori","Nominal (Rp)","Catatan"`,
  ];

  transactions.forEach((t, idx) => {
    const jenis = t.type === 'income' ? 'Pemasukan' : 'Pengeluaran';
    rows.push(
      `"${idx + 1}","${t.transaction_date}","${jenis}",${escapeCsvCell(t.category_name)},"${t.amount}",${escapeCsvCell(t.note)}`
    );
  });

  const csvContent = '\uFEFF' + rows.join('\r\n');
  const fileName = `uangku_laporan_${monthYear}.csv`;

  if (Platform.OS === 'web') {
    if (typeof window !== 'undefined' && typeof document !== 'undefined') {
      const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      try {
        link.setAttribute('href', url);
        link.setAttribute('download', fileName);
        document.body.appendChild(link);
        link.click();
      } finally {
        link.remove();
        URL.revokeObjectURL(url);
      }
    }
    return fileName;
  }

  const file = new File(Paths.cache, fileName);
  await file.write(csvContent);
  const fileUri = file.uri;

  if (await isAvailableAsync()) {
    await runWithoutAutoLock(() =>
      shareAsync(fileUri, {
        mimeType: 'text/csv',
        dialogTitle: `Ekspor Laporan CSV - ${label}`,
        UTI: 'public.comma-separated-values-text',
      })
    );
  }

  return fileUri;
}

export async function exportMonthlyReportPdf(monthYear: string): Promise<string> {
  const [summary, transactions] = await Promise.all([
    getMonthlySummary(monthYear),
    getTransactions({ monthYear }),
  ]);

  const label = formatMonthYearLabel(monthYear);

  const breakdownRowsHtml = summary.expense_breakdown
    .map(
      (b) => `
      <tr>
        <td style="padding: 8px 12px; border-bottom: 1px solid #EEF2F6;">${escapeHtml(b.category_name)}</td>
        <td style="padding: 8px 12px; border-bottom: 1px solid #EEF2F6; text-align: right; font-variant-numeric: tabular-nums;">${b.percentage}%</td>
        <td style="padding: 8px 12px; border-bottom: 1px solid #EEF2F6; text-align: right; font-variant-numeric: tabular-nums; font-weight: 600;">${formatRupiah(b.total_amount)}</td>
      </tr>
    `
    )
    .join('');

  const transactionRowsHtml = transactions
    .map(
      (t, idx) => `
      <tr>
        <td style="padding: 8px 12px; border-bottom: 1px solid #EEF2F6; color: #52565A;">${idx + 1}</td>
        <td style="padding: 8px 12px; border-bottom: 1px solid #EEF2F6;">${formatFullDateId(t.transaction_date)}</td>
        <td style="padding: 8px 12px; border-bottom: 1px solid #EEF2F6; font-weight: 500;">${escapeHtml(t.category_name)}</td>
        <td style="padding: 8px 12px; border-bottom: 1px solid #EEF2F6; color: #52565A;">${t.note ? escapeHtml(t.note) : '-'}</td>
        <td style="padding: 8px 12px; border-bottom: 1px solid #EEF2F6; text-align: right; font-variant-numeric: tabular-nums; font-weight: 600; color: ${
          t.type === 'income' ? '#246B3A' : '#1B1D1F'
        };">
          ${formatRupiah(t.amount, { type: t.type, showPlusForIncome: true })}
        </td>
      </tr>
    `
    )
    .join('');

  const html = `
    <!DOCTYPE html>
    <html lang="id">
      <head>
        <meta charset="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1.0" />
        <title>Laporan Keuangan Uangku - ${escapeHtml(label)}</title>
        <style>
          body {
            font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif;
            background-color: #FFFFFF;
            color: #1B1D1F;
            margin: 0;
            padding: 32px;
          }
          .header {
            border-bottom: 2px solid #1B1D1F;
            padding-bottom: 16px;
            margin-bottom: 24px;
          }
          .title {
            font-size: 26px;
            font-weight: 700;
            margin: 0 0 4px 0;
          }
          .subtitle {
            font-size: 14px;
            color: #52565A;
            margin: 0;
          }
          .summary-grid {
            display: grid;
            grid-template-columns: repeat(3, 1fr);
            gap: 16px;
            margin-bottom: 32px;
          }
          .summary-card {
            border: 1px solid #E2E5E9;
            border-radius: 12px;
            padding: 16px;
            background-color: #F8FAFC;
          }
          .card-label {
            font-size: 13px;
            color: #52565A;
            margin-bottom: 6px;
          }
          .card-value {
            font-size: 20px;
            font-weight: 600;
            font-variant-numeric: tabular-nums;
          }
          .income-val { color: #246B3A; }
          .net-val { color: #1652B8; }
          .section-title {
            font-size: 18px;
            font-weight: 600;
            margin: 28px 0 12px 0;
          }
          table {
            width: 100%;
            border-collapse: collapse;
            font-size: 14px;
            margin-bottom: 24px;
          }
          th {
            background-color: #F3F5F7;
            padding: 10px 12px;
            text-align: left;
            font-weight: 600;
            border-bottom: 1px solid #E2E5E9;
          }
          .footer {
            margin-top: 40px;
            padding-top: 16px;
            border-top: 1px solid #E2E5E9;
            font-size: 12px;
            color: #686C70;
            text-align: center;
          }
        </style>
      </head>
      <body>
        <div class="header">
          <h1 class="title">Uangku</h1>
          <p class="subtitle">Laporan Keuangan & Anggaran Bulanan · Periode ${escapeHtml(label)}</p>
        </div>

        <div class="summary-grid">
          <div class="summary-card">
            <div class="card-label">Total Pemasukan</div>
            <div class="card-value income-val">+${formatRupiah(summary.monthly_income)}</div>
          </div>
          <div class="summary-card">
            <div class="card-label">Total Pengeluaran</div>
            <div class="card-value">${formatRupiah(summary.monthly_expense)}</div>
          </div>
          <div class="summary-card">
            <div class="card-label">Selisih Bersih</div>
            <div class="card-value net-val">${formatRupiah(summary.monthly_net)}</div>
          </div>
        </div>

        ${
          summary.expense_breakdown.length > 0
            ? `
          <div class="section-title">Rincian Pengeluaran per Kategori</div>
          <table>
            <thead>
              <tr>
                <th>Kategori</th>
                <th style="text-align: right;">Persentase</th>
                <th style="text-align: right;">Total Nominal</th>
              </tr>
            </thead>
            <tbody>
              ${breakdownRowsHtml}
            </tbody>
          </table>
        `
            : ''
        }

        <div class="section-title">Riwayat Transaksi (${transactions.length} Catatan)</div>
        <table>
          <thead>
            <tr>
              <th style="width: 40px;">No</th>
              <th>Tanggal</th>
              <th>Kategori</th>
              <th>Catatan</th>
              <th style="text-align: right;">Nominal</th>
            </tr>
          </thead>
          <tbody>
            ${
              transactions.length > 0
                ? transactionRowsHtml
                : `<tr><td colspan="5" style="padding: 16px; text-align: center; color: #52565A;">Belum ada transaksi pada periode ini.</td></tr>`
            }
          </tbody>
        </table>

        <div class="footer">
          Dicetak secara offline dari aplikasi Uangku · ${new Date().toLocaleDateString('id-ID')}
        </div>
      </body>
    </html>
  `;

  if (Platform.OS === 'web') {
    await runWithoutAutoLock(() => Print.printAsync({ html }));
    return 'print-dialog';
  }

  const { uri } = await Print.printToFileAsync({ html });
  if (await isAvailableAsync()) {
    await runWithoutAutoLock(() =>
      shareAsync(uri, {
        UTI: '.pdf',
        mimeType: 'application/pdf',
        dialogTitle: `Ekspor Laporan PDF - ${label}`,
      })
    );
  }

  return uri;
}
