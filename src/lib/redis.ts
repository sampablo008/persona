import "server-only";

import { Redis } from "@upstash/redis";
import { env } from "@/lib/env";
import { StorageError } from "@/lib/errors";
import { logger } from "@/lib/logger";

const REDIS_WRITE_HINT =
  "Your Upstash Redis REST token cannot write (NOPERM). In the Upstash console, copy the token from your database's REST API section — not a read-only or scoped token.";

function redisWriteMessage(err: unknown): string {
  const detail = err instanceof Error ? err.message : String(err);
  if (/NOPERM/i.test(detail)) {
    return REDIS_WRITE_HINT;
  }
  return `Redis write failed: ${detail}`;
}

export const redis = new Redis({
  url: env.UPSTASH_REDIS_REST_URL,
  token: env.UPSTASH_REDIS_REST_TOKEN,
});

/** Increment with TTL; returns null when Redis is unavailable (rate limits are skipped). */
export async function redisIncrWithExpiry(
  key: string,
  ttlSeconds: number,
): Promise<number | null> {
  try {
    const count = await redis.incr(key);
    if (count === 1) {
      await redis.expire(key, ttlSeconds);
    }
    return count;
  } catch (err) {
    logger.warn("redis_unavailable", {
      op: "incr",
      key,
      message: err instanceof Error ? err.message : String(err),
    });
    return null;
  }
}

/** GET that returns null on Redis errors instead of throwing. */
export async function redisGetSafe<T>(key: string): Promise<T | null> {
  try {
    return await redis.get<T>(key);
  } catch (err) {
    logger.warn("redis_unavailable", {
      op: "get",
      key,
      message: err instanceof Error ? err.message : String(err),
    });
    return null;
  }
}

/** SET that no-ops on Redis errors instead of throwing. */
export async function redisSetSafe(
  key: string,
  value: string,
  options?: { ex: number },
): Promise<void> {
  try {
    await redis.set(key, value, options);
  } catch (err) {
    logger.warn("redis_unavailable", {
      op: "set",
      key,
      message: err instanceof Error ? err.message : String(err),
    });
  }
}

/** SET JSON-serializable value; returns false when Redis rejects the write. */
export async function redisSetObjectSafe<T>(
  key: string,
  value: T,
  options?: { ex: number },
): Promise<boolean> {
  try {
    await redis.set(key, value, options);
    return true;
  } catch (err) {
    logger.warn("redis_unavailable", {
      op: "set",
      key,
      message: err instanceof Error ? err.message : String(err),
    });
    return false;
  }
}

/** DECR that no-ops on Redis errors instead of throwing. */
export async function redisDecrSafe(key: string): Promise<void> {
  try {
    await redis.decr(key);
  } catch (err) {
    logger.warn("redis_unavailable", {
      op: "decr",
      key,
      message: err instanceof Error ? err.message : String(err),
    });
  }
}

/** SET that throws StorageError when Redis rejects the write. */
export async function redisSetRequired(
  key: string,
  value: string,
  options?: { ex: number },
): Promise<void> {
  try {
    await redis.set(key, value, options);
  } catch (err) {
    throw new StorageError(redisWriteMessage(err));
  }
}

/** SADD that throws StorageError when Redis rejects the write. */
export async function redisSaddRequired(
  key: string,
  member: string,
): Promise<void> {
  try {
    await redis.sadd(key, member);
  } catch (err) {
    throw new StorageError(redisWriteMessage(err));
  }
}

/** DEL that throws StorageError when Redis rejects the write. */
export async function redisDelRequired(key: string): Promise<void> {
  try {
    await redis.del(key);
  } catch (err) {
    throw new StorageError(redisWriteMessage(err));
  }
}

/** SREM that throws StorageError when Redis rejects the write. */
export async function redisSremRequired(
  key: string,
  member: string,
): Promise<void> {
  try {
    await redis.srem(key, member);
  } catch (err) {
    throw new StorageError(redisWriteMessage(err));
  }
}
