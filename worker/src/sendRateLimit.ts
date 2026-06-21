/** In-memory send rate limit per WhatsApp account (single worker process). */
const SEND_LIMIT_PER_MINUTE = 20;
const WINDOW_MS = 60_000;

const buckets = new Map<string, { count: number; windowStart: number }>();

export function assertSendRateLimit(accountId: string): void {
  const now = Date.now();
  const entry = buckets.get(accountId);

  if (!entry || now - entry.windowStart >= WINDOW_MS) {
    buckets.set(accountId, { count: 1, windowStart: now });
    return;
  }

  entry.count += 1;
  if (entry.count > SEND_LIMIT_PER_MINUTE) {
    throw new Error(
      `Send limit exceeded: max ${SEND_LIMIT_PER_MINUTE} messages per minute for this account`,
    );
  }
}
