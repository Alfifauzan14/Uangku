let activeSystemDialogCount = 0;

/**
 * Reports whether an OS dialog (biometric prompt, share sheet, print dialog)
 * is currently open so AppState background transitions do not lock the app mid-flow.
 */
export function isSystemDialogActive(): boolean {
  return activeSystemDialogCount > 0;
}

export async function runWithoutAutoLock<T>(task: () => Promise<T>): Promise<T> {
  activeSystemDialogCount += 1;
  try {
    return await task();
  } finally {
    activeSystemDialogCount = Math.max(0, activeSystemDialogCount - 1);
  }
}
