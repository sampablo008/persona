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
};
