const inFlightOps = new Map<string, Promise<unknown>>();
const completedOps = new Map<string, { expiresAt: number; result: unknown }>();

/**
 * Coalesces concurrent identical email operations and deduplicates rapid
 * retries for the same logical operation key within `ttlMs` without blocking
 * future distinct operations.
 */
export async function withEmailIdempotency<T>(
  operationKey: string,
  fn: () => Promise<T>,
  ttlMs = 15_000
): Promise<{ value: T; deduplicated: boolean }> {
  const now = Date.now();
  for (const [k, entry] of completedOps.entries()) {
    if (entry.expiresAt <= now) {
      completedOps.delete(k);
    }
  }

  const cached = completedOps.get(operationKey);
  if (cached && cached.expiresAt > now) {
    return { value: cached.result as T, deduplicated: true };
  }

  const existingInFlight = inFlightOps.get(operationKey);
  if (existingInFlight) {
    const value = (await existingInFlight) as T;
    return { value, deduplicated: true };
  }

  const promise = fn()
    .then((result) => {
      completedOps.set(operationKey, {
        expiresAt: Date.now() + ttlMs,
        result,
      });
      return result;
    })
    .finally(() => {
      inFlightOps.delete(operationKey);
    });

  inFlightOps.set(operationKey, promise);
  const value = await promise;
  return { value, deduplicated: false };
}

export function clearEmailIdempotencyForTests(): void {
  inFlightOps.clear();
  completedOps.clear();
}
