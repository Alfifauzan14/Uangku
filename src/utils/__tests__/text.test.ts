import { describe, expect, it } from 'vitest';
import { normalizeNote } from '../text';

describe('text utilities', () => {
  it('trims whitespace and handles empty values', () => {
    expect(normalizeNote(undefined)).toBe('');
    expect(normalizeNote(null)).toBe('');
    expect(normalizeNote('  Makan siang  ')).toBe('Makan siang');
  });

  it('accepts up to 200 characters and rejects longer notes', () => {
    const exact = 'a'.repeat(200);
    expect(normalizeNote(exact)).toBe(exact);
    expect(() => normalizeNote('a'.repeat(201))).toThrow(
      'Catatan maksimal 200 karakter.'
    );
  });
});
