import { describe, expect, it, vi } from 'vitest';
import { escapeCsvCell, escapeHtml } from '../exporter';

vi.mock('react-native', () => ({ Platform: { OS: 'android' } }));
vi.mock('expo-print', () => ({}));
vi.mock('expo-sharing', () => ({}));
vi.mock('expo-file-system', () => ({ File: class {}, Paths: { cache: '' } }));
vi.mock('../../db/repositories/reportRepo', () => ({}));
vi.mock('../../db/repositories/transactionRepo', () => ({}));

describe('exporter sanitization', () => {
  it('neutralizes CSV formula injection triggers including whitespace and control prefixes', () => {
    expect(escapeCsvCell('=SUM(A1:A2)')).toBe(`"'=SUM(A1:A2)"`);
    expect(escapeCsvCell('+1+1')).toBe(`"'+1+1"`);
    expect(escapeCsvCell('-2+3')).toBe(`"'-2+3"`);
    expect(escapeCsvCell('@SUM(1,2)')).toBe(`"'@SUM(1,2)"`);
    expect(escapeCsvCell('\t=cmd|calc')).toBe(`"'\t=cmd|calc"`);
    expect(escapeCsvCell('\r\n=1+1')).toBe(`"'\r\n=1+1"`);
    expect(escapeCsvCell('  =1+1')).toBe(`"'  =1+1"`);
    expect(escapeCsvCell('Makan "Siang"')).toBe(`"Makan ""Siang"""`);
    expect(escapeCsvCell('Belanja rutin')).toBe(`"Belanja rutin"`);
  });

  it('escapes HTML special characters', () => {
    expect(escapeHtml(`<script>alert("x"&'y')</script>`)).toBe(
      '&lt;script&gt;alert(&quot;x&quot;&amp;&#39;y&#39;)&lt;/script&gt;'
    );
  });
});
