import { generateText } from "ai";
import { isLikelyEnglish } from "@/lib/language";
import { resolvePersonaModel } from "@/lib/suggestionModel";
import {
  getCachedTranslation,
  setCachedTranslation,
} from "@/repositories/translationCacheRepo";
import type { Agent } from "@/schemas/agent";
import type { TranslateResponse } from "@/schemas/translate";

function cacheKey(text: string, agentId: string, referenceText?: string): string {
  const ref = referenceText?.trim();
  const body = ref ? `${text}\n---\n${ref}` : text;
  return `${agentId}\n---\n${body}`;
}

export const translateService = {
  async translate(
    text: string,
    agent: Agent,
    referenceText?: string,
  ): Promise<TranslateResponse> {
    const key = cacheKey(text, agent.id, referenceText);
    const cached = await getCachedTranslation(key);
    if (cached) return cached;

    const conversationNonEnglish = Boolean(
      referenceText?.trim() && !isLikelyEnglish(referenceText),
    );

    if (!conversationNonEnglish && isLikelyEnglish(text)) {
      const result: TranslateResponse = { isEnglish: true };
      await setCachedTranslation(key, result);
      return result;
    }

    const resolved = resolvePersonaModel(agent);
    if (!resolved) {
      const result: TranslateResponse = { isEnglish: false };
      await setCachedTranslation(key, result);
      return result;
    }

    const result = await generateText({
      model: resolved.model,
      system:
        "You translate chat messages into English. Reply with only the English translation. No quotes, labels, or commentary.",
      prompt: text,
      maxOutputTokens: 1024,
    });

    const translated = result.text.trim();
    if (!translated) {
      const empty: TranslateResponse = { isEnglish: false };
      await setCachedTranslation(key, empty);
      return empty;
    }

    const response: TranslateResponse = { isEnglish: false, translated };
    await setCachedTranslation(key, response);
    return response;
  },

  /**
   * Translate many non-English texts in ONE LLM call instead of N.
   * Caller is responsible for filtering out English texts. Redis is checked
   * per item first, so only true cache misses reach the model.
   *
   * Returns a Map of id -> English translation. Items that fail to translate
   * are simply absent from the map (caller leaves them untranslated).
   */
  async translateMany(
    items: { id: string; text: string }[],
    agent: Agent,
  ): Promise<Map<string, string>> {
    const out = new Map<string, string>();
    if (items.length === 0) return out;

    const misses: { id: string; text: string }[] = [];
    await Promise.all(
      items.map(async (item) => {
        const cached = await getCachedTranslation(cacheKey(item.text, agent.id));
        if (cached?.translated) out.set(item.id, cached.translated);
        else misses.push(item);
      }),
    );
    if (misses.length === 0) return out;

    const resolved = resolvePersonaModel(agent);
    if (!resolved) return out;

    // Chunk so one bad/huge batch can't blow the output token budget or
    // derail alignment. Chunks run concurrently.
    const CHUNK = 20;
    const chunks: { id: string; text: string }[][] = [];
    for (let i = 0; i < misses.length; i += CHUNK) chunks.push(misses.slice(i, i + CHUNK));

    await Promise.all(
      chunks.map(async (chunk) => {
        const payload = chunk.map((m, i) => ({ i, text: m.text }));
        const result = await generateText({
          model: resolved.model,
          system:
            "You translate chat messages into English. Input is a JSON array of " +
            '{"i":number,"text":string}. Reply with ONLY a JSON array of ' +
            '{"i":number,"en":string} — same i values, English translation in "en", ' +
            "no commentary, no code fences.",
          prompt: JSON.stringify(payload),
          maxOutputTokens: 4096,
        });

        const parsed = parseBatchResult(result.text);
        if (!parsed) return;

        await Promise.all(
          parsed.map(async ({ i, en }) => {
            const item = chunk[i];
            const translated = en?.trim();
            if (!item || !translated) return;
            out.set(item.id, translated);
            await setCachedTranslation(cacheKey(item.text, agent.id), {
              isEnglish: false,
              translated,
            });
          }),
        );
      }),
    );

    return out;
  },
};

/** Defensively parse the model's JSON array reply; tolerate code fences. */
function parseBatchResult(text: string): { i: number; en: string }[] | null {
  const trimmed = text.trim().replace(/^```(?:json)?/i, "").replace(/```$/, "").trim();
  const start = trimmed.indexOf("[");
  const end = trimmed.lastIndexOf("]");
  if (start === -1 || end === -1 || end < start) return null;
  try {
    const arr = JSON.parse(trimmed.slice(start, end + 1)) as unknown;
    if (!Array.isArray(arr)) return null;
    return arr
      .filter(
        (e): e is { i: number; en: string } =>
          typeof e === "object" &&
          e !== null &&
          typeof (e as { i: unknown }).i === "number" &&
          typeof (e as { en: unknown }).en === "string",
      )
      .map((e) => ({ i: e.i, en: e.en }));
  } catch {
    return null;
  }
}
