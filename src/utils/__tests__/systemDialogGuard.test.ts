import { describe, expect, it } from 'vitest';
import { isSystemDialogActive, runWithoutAutoLock } from '../systemDialogGuard';

describe('systemDialogGuard', () => {
  it('tracks active system dialogs and resets on completion or error', async () => {
    expect(isSystemDialogActive()).toBe(false);

    const result = await runWithoutAutoLock(async () => {
      expect(isSystemDialogActive()).toBe(true);
      return 'ok';
    });

    expect(result).toBe('ok');
    expect(isSystemDialogActive()).toBe(false);

    await expect(
      runWithoutAutoLock(async () => {
        expect(isSystemDialogActive()).toBe(true);
        throw new Error('cancelled');
      })
    ).rejects.toThrow('cancelled');

    expect(isSystemDialogActive()).toBe(false);
  });
});
