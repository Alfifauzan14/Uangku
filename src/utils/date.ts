import type { RecurringFrequency } from '../types/models';

const MONTH_NAMES_ID = [
  'Januari',
  'Februari',
  'Maret',
  'April',
  'Mei',
  'Juni',
  'Juli',
  'Agustus',
  'September',
  'Oktober',
  'November',
  'Desember',
];

const SHORT_MONTH_NAMES_ID = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'Mei',
  'Jun',
  'Jul',
  'Agu',
  'Sep',
  'Okt',
  'Nov',
  'Des',
];

export function getTodayDateString(now: Date = new Date()): string {
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function getCurrentMonthYear(now: Date = new Date()): string {
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  return `${year}-${month}`;
}

export function isValidDateString(dateStr: string): boolean {
  if (!/^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/.test(dateStr)) {
    return false;
  }
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  return dt.getFullYear() === y && dt.getMonth() === m - 1 && dt.getDate() === d;
}

export function isValidMonthYear(monthYear: string): boolean {
  return /^\d{4}-(0[1-9]|1[0-2])$/.test(monthYear);
}

export function formatMonthYearLabel(monthYear: string): string {
  if (!isValidMonthYear(monthYear)) {
    return monthYear;
  }
  const [yearStr, monthStr] = monthYear.split('-');
  const monthIndex = Number.parseInt(monthStr, 10) - 1;
  return `${MONTH_NAMES_ID[monthIndex] ?? monthStr} ${yearStr}`;
}

export function shiftMonthYear(monthYear: string, deltaMonths: number): string {
  if (!isValidMonthYear(monthYear)) {
    return getCurrentMonthYear();
  }
  const [yearStr, monthStr] = monthYear.split('-');
  const year = Number.parseInt(yearStr, 10);
  const monthIndex = Number.parseInt(monthStr, 10) - 1;
  const target = new Date(year, monthIndex + deltaMonths, 1);
  return getCurrentMonthYear(target);
}

export function formatShortDateId(dateStr: string): string {
  if (!isValidDateString(dateStr)) {
    return dateStr;
  }
  const [yearStr, monthStr, dayStr] = dateStr.split('-');
  const monthIndex = Number.parseInt(monthStr, 10) - 1;
  const day = Number.parseInt(dayStr, 10);
  return `${day} ${SHORT_MONTH_NAMES_ID[monthIndex] ?? monthStr} ${yearStr}`;
}

export function formatFullDateId(dateStr: string): string {
  if (!isValidDateString(dateStr)) {
    return dateStr;
  }
  const [yearStr, monthStr, dayStr] = dateStr.split('-');
  const monthIndex = Number.parseInt(monthStr, 10) - 1;
  const day = Number.parseInt(dayStr, 10);
  return `${day} ${MONTH_NAMES_ID[monthIndex] ?? monthStr} ${yearStr}`;
}

export function advanceDateByFrequency(
  dateStr: string,
  frequency: RecurringFrequency
): string {
  if (!isValidDateString(dateStr)) {
    throw new Error('Format tanggal tidak valid (YYYY-MM-DD).');
  }
  const [year, month, day] = dateStr.split('-').map(Number);

  if (frequency === 'daily') {
    return getTodayDateString(new Date(year, month - 1, day + 1));
  }
  if (frequency === 'weekly') {
    return getTodayDateString(new Date(year, month - 1, day + 7));
  }
  if (frequency === 'monthly') {
    const maxDay = new Date(year, month + 1, 0).getDate();
    return getTodayDateString(new Date(year, month, Math.min(day, maxDay)));
  }

  const maxDay = new Date(year + 1, month, 0).getDate();
  return getTodayDateString(new Date(year + 1, month - 1, Math.min(day, maxDay)));
}

export function getShortMonthLabel(monthYear: string): string {
  if (!isValidMonthYear(monthYear)) {
    return monthYear;
  }
  const [, monthStr] = monthYear.split('-');
  const monthIndex = Number.parseInt(monthStr, 10) - 1;
  return SHORT_MONTH_NAMES_ID[monthIndex] ?? monthStr;
}

export function getRecentMonthYears(endMonthYear: string, count: number): string[] {
  if (!isValidMonthYear(endMonthYear)) {
    throw new Error('Periode bulan tidak valid.');
  }
  if (count <= 0) {
    return [];
  }
  const months: string[] = [];
  for (let i = count - 1; i >= 0; i--) {
    months.push(shiftMonthYear(endMonthYear, -i));
  }
  return months;
}
