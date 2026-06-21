import { RateLimitError } from "@/lib/errors";
import { redisIncrWithExpiry } from "@/lib/redis";

const CHAT_LIMIT = 30;
const CHAT_WINDOW_SECONDS = 60;

function chatRateLimitKey(sessionId: string) {
  return `ratelimit:chat:${sessionId}`;
}

export async function assertChatRateLimit(sessionId: string): Promise<void> {
  const key = chatRateLimitKey(sessionId);
  const count = await redisIncrWithExpiry(key, CHAT_WINDOW_SECONDS);
  if (count === null) return;

  if (count > CHAT_LIMIT) {
    throw new RateLimitError(
      `Rate limit exceeded: ${CHAT_LIMIT} messages per minute`,
    );
  }
}

export function getChatRateLimitHeaders(): Record<string, string> {
  return {
    "X-RateLimit-Limit": String(CHAT_LIMIT),
    "X-RateLimit-Window": String(CHAT_WINDOW_SECONDS),
  };
}
