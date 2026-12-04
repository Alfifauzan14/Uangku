import type { TransactionType } from '../types/models';

export function formatNumberWithDots(value: number): string {
  const rounded = Math.round(Math.abs(value));
  return rounded.toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
}

export function formatRupiah(
  amount: number,
  options?: {
    type?: TransactionType;
    showPlusForIncome?: boolean;
    showMinusForExpense?: boolean;
  }
): string {
  const formattedDigits = formatNumberWithDots(amount);
  if (amount < 0) {
    return `-Rp${formattedDigits}`;
  }
  if (options?.type === 'income' && (options.showPlusForIncome ?? true)) {
    return `+Rp${formattedDigits}`;
  }
  if (options?.type === 'expense' && options.showMinusForExpense) {
    return `-Rp${formattedDigits}`;
  }
  return `Rp${formattedDigits}`;
}

export const MAX_CURRENCY_DIGITS = 12;

export function stripNonDigits(raw: string): string {
  return raw.replace(/[^0-9]/g, '');
}

export function formatRupiahInputDisplay(rawDigits: string): string {
  const digits = stripNonDigits(rawDigits)
    .replace(/^0+/, '')
    .slice(0, MAX_CURRENCY_DIGITS);
  if (!digits) {
    return '';
  }
  return digits.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
}

export function parseRupiahInputToNumber(rawText: string): number {
  const digits = stripNonDigits(rawText).slice(0, MAX_CURRENCY_DIGITS);
  if (!digits) {
    return 0;
  }
  const parsed = Number.parseInt(digits, 10);
  return Number.isNaN(parsed) ? 0 : parsed;
}
