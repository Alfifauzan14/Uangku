import { describe, expect, it } from 'vitest';
import {
  formatNumberWithDots,
  formatRupiah,
  formatRupiahInputDisplay,
  MAX_CURRENCY_DIGITS,
  parseRupiahInputToNumber,
  stripNonDigits,
} from '../currency';

describe('currency utilities', () => {
  it('formats numbers with Indonesian dot separators', () => {
    expect(formatNumberWithDots(0)).toBe('0');
    expect(formatNumberWithDots(1500)).toBe('1.500');
    expect(formatNumberWithDots(-2500000)).toBe('2.500.000');
    expect(formatNumberWithDots(1234.6)).toBe('1.235');
  });

  it('formats Rupiah strings according to transaction type and options', () => {
    expect(formatRupiah(50000)).toBe('Rp50.000');
    expect(formatRupiah(-50000)).toBe('-Rp50.000');
    expect(formatRupiah(50000, { type: 'income' })).toBe('+Rp50.000');
    expect(
      formatRupiah(50000, { type: 'income', showPlusForIncome: false })
    ).toBe('Rp50.000');
    expect(formatRupiah(50000, { type: 'expense' })).toBe('Rp50.000');
    expect(
      formatRupiah(50000, { type: 'expense', showMinusForExpense: true })
    ).toBe('-Rp50.000');
  });

  it('strips non-digits and formats input display without leading zeros', () => {
    expect(stripNonDigits('Rp 12.345abc')).toBe('12345');
    expect(formatRupiahInputDisplay('0000')).toBe('');
    expect(formatRupiahInputDisplay('0050000')).toBe('50.000');
    expect(formatRupiahInputDisplay('9'.repeat(MAX_CURRENCY_DIGITS + 3))).toBe(
      '999.999.999.999'
    );
  });

  it('parses formatted input text back to safe integer', () => {
    expect(parseRupiahInputToNumber('')).toBe(0);
    expect(parseRupiahInputToNumber('Rp 1.250.000')).toBe(1250000);
    expect(parseRupiahInputToNumber('9'.repeat(MAX_CURRENCY_DIGITS + 5))).toBe(
      999999999999
    );
  });
});
