export interface MfaFactorSummary {
  id: string;
  status: string;
  friendly_name?: string;
}

export type MfaLifecycleState =
  | 'not-configured'
  | 'pending-verification'
  | 'enabled';

export function classifyMfaState(
  factors: MfaFactorSummary[],
  hasPendingSetup: boolean
): MfaLifecycleState {
  if (factors.some((f) => f.status === 'verified')) {
    return 'enabled';
  }
  if (hasPendingSetup || factors.some((f) => f.status !== 'verified')) {
    return 'pending-verification';
  }
  return 'not-configured';
}

/**
 * Safely cleans up only unverified/pending TOTP factors so closing or
 * abandoning 2FA setup never leaves orphaned factors or deletes verified 2FA.
 */
export async function unenrollUnverifiedTotpFactors(
  factors: MfaFactorSummary[],
  unenrollFn: (factorId: string) => Promise<void>
): Promise<string[]> {
  const removed: string[] = [];
  for (const factor of factors) {
    if (factor.status !== 'verified') {
      await unenrollFn(factor.id);
      removed.push(factor.id);
    }
  }
  return removed;
}
