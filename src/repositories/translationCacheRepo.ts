import "server-only";

import { createHash } from "crypto";
import { TRANSLATION_CACHE_PREFIX, TRANSLATION_CACHE_TTL_SECONDS } from "@/lib/translationConstants";
import { redisGetSafe, redisSetObjectSafe } from "@/lib/redis";
import type { TranslateResponse } from "@/schemas/translate";

function cacheKey(text: string): string {
  const hash = createHash("sha256").update(text.trim()).digest("hex");
  return `${TRANSLATION_CACHE_PREFIX}:${hash}`;
}

export async function getCachedTranslation(text: string): Promise<TranslateResponse | null> {
  const raw = await redisGetSafe<TranslateResponse>(cacheKey(text));
  if (!raw || typeof raw.isEnglish !== "boolean") return null;
  return raw;
}

export async function setCachedTranslation(
  text: string,
  result: TranslateResponse,
): Promise<void> {
  await redisSetObjectSafe(cacheKey(text), result, {
    ex: TRANSLATION_CACHE_TTL_SECONDS,
  });
}
