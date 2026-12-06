import { describe, expect, it } from 'vitest';
import {
  advanceDateByFrequency,
  formatFullDateId,
  formatMonthYearLabel,
  formatShortDateId,
  getCurrentMonthYear,
  getRecentMonthYears,
  getTodayDateString,
  isValidDateString,
  isValidMonthYear,
  shiftMonthYear,
} from '../date';

describe('date utilities', () => {
  it('validates calendar dates and month-year strings strictly', () => {
    expect(isValidDateString('2026-02-28')).toBe(true);
    expect(isValidDateString('2026-02-29')).toBe(false);
    expect(isValidDateString('2024-02-29')).toBe(true);
    expect(isValidDateString('2026-13-01')).toBe(false);
    expect(isValidMonthYear('2026-12')).toBe(true);
    expect(isValidMonthYear('2026-00')).toBe(false);
  });

  it('formats dates and months in Indonesian', () => {
    expect(getTodayDateString(new Date(2026, 0, 5))).toBe('2026-01-05');
    expect(getCurrentMonthYear(new Date(2026, 11, 6))).toBe('2026-12');
    expect(formatMonthYearLabel('2026-08')).toBe('Agustus 2026');
    expect(formatShortDateId('2026-05-03')).toBe('3 Mei 2026');
    expect(formatFullDateId('2026-12-06')).toBe('6 Desember 2026');
  });

  it('shifts month-year across year boundaries and builds recent ranges', () => {
    expect(shiftMonthYear('2026-01', -1)).toBe('2025-12');
    expect(shiftMonthYear('2026-12', 2)).toBe('2027-02');
    expect(getRecentMonthYears('2026-02', 3)).toEqual([
      '2025-12',
      '2026-01',
      '2026-02',
    ]);
    expect(getRecentMonthYears('2026-02', 0)).toEqual([]);
  });

  it('advances recurring dates and clamps end-of-month dates', () => {
    expect(advanceDateByFrequency('2026-01-31', 'daily')).toBe('2026-02-01');
    expect(advanceDateByFrequency('2026-01-28', 'weekly')).toBe('2026-02-04');
    expect(advanceDateByFrequency('2026-01-31', 'monthly')).toBe('2026-02-28');
    expect(advanceDateByFrequency('2024-02-29', 'yearly')).toBe('2025-02-28');
    expect(() => advanceDateByFrequency('bad-date', 'daily')).toThrow();
  });
});
