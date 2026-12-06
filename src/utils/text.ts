export function normalizeNote(note?: string | null): string {
  const trimmed = (note ?? '').trim();
  if (trimmed.length > 200) {
    throw new Error('Catatan maksimal 200 karakter.');
  }
  return trimmed;
}
