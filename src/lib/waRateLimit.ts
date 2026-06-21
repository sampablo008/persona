import "server-only";

import { RateLimitError } from "@/lib/errors";
import {
  redisDecrSafe,
  redisGetSafe,
  redisIncrWithExpiry,
  redisSetSafe,
} from "@/lib/redis";
import {
  WA_DAILY_SUGGESTION_CAP_DEFAULT,
  WA_SEND_LIMIT_PER_MINUTE,
  WA_SUGGESTION_COOLDOWN_SECONDS,
} from "@/lib/waConstants";

const SEND_WINDOW_SECONDS = 60;

function sendKey(accountId: string) {
  return `wa:ratelimit:send:${accountId}`;
}

function dailySuggestionsKey(userId: string) {
  const day = new Date().toISOString().slice(0, 10);
  return `wa:ratelimit:suggestions:${userId}:${day}`;
}

function suggestionCooldownKey(chatId: string) {
  return `wa:ratelimit:suggestion:chat:${chatId}`;
}

export async function assertWaSendRateLimit(accountId: string): Promise<void> {
  const key = sendKey(accountId);
  const count = await redisIncrWithExpiry(key, SEND_WINDOW_SECONDS);
  if (count === null) return;
  if (count > WA_SEND_LIMIT_PER_MINUTE) {
    throw new RateLimitError(
      `Send limit exceeded: max ${WA_SEND_LIMIT_PER_MINUTE} messages per minute for this account`,
    );
  }
}

export async function assertDailySuggestionCap(
  userId: string,
  cap: number = WA_DAILY_SUGGESTION_CAP_DEFAULT,
): Promise<{ used: number; cap: number }> {
  const key = dailySuggestionsKey(userId);
  const count = await redisIncrWithExpiry(key, 86400);
  if (count === null) return { used: 0, cap };
  if (count > cap) {
    await redisDecrSafe(key);
    throw new RateLimitError(
      `Daily AI suggestion limit reached (${cap}/day). Resets at midnight UTC.`,
    );
  }
  return { used: count, cap };
}

export async function getDailySuggestionUsage(
  userId: string,
  cap: number = WA_DAILY_SUGGESTION_CAP_DEFAULT,
): Promise<{ used: number; cap: number }> {
  const key = dailySuggestionsKey(userId);
  const raw = await redisGetSafe<number>(key);
  const used = typeof raw === "number" ? raw : 0;
  return { used, cap };
}

export async function assertSuggestionCooldown(chatId: string): Promise<void> {
  const key = suggestionCooldownKey(chatId);
  const exists = await redisGetSafe<string>(key);
  if (exists) {
    throw new RateLimitError(
      `Please wait ${WA_SUGGESTION_COOLDOWN_SECONDS}s before regenerating the reply suggestion`,
    );
  }
  await redisSetSafe(key, "1", { ex: WA_SUGGESTION_COOLDOWN_SECONDS });
}
