/** Cached English translations TTL in Redis (7 days). */
export const TRANSLATION_CACHE_TTL_SECONDS = 7 * 24 * 60 * 60;

export const TRANSLATION_CACHE_PREFIX = "kb:translate:v2";

/**
 * Only auto-translate messages newer than this. Old history is rarely read, so
 * skipping it cuts LLM calls on chats with long backlogs. Operators can still
 * translate older messages on demand (future: a per-message "translate" action).
 */
export const TRANSLATE_MAX_AGE_DAYS = 5;

/** True when a message timestamp is recent enough to auto-translate. */
export function isWithinTranslateWindow(timestamp: string, now = Date.now()): boolean {
  const ageMs = now - new Date(timestamp).getTime();
  return ageMs <= TRANSLATE_MAX_AGE_DAYS * 24 * 60 * 60 * 1000;
}
