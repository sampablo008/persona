import "server-only";

import { createOpenAI } from "@ai-sdk/openai";
import { env } from "@/lib/env";

export function isOpenRouterConfigured(): boolean {
  return Boolean(env.OPENROUTER_API_KEY);
}

/** OpenAI-compatible client pointed at OpenRouter. */
export function getOpenRouterProvider() {
  const apiKey = env.OPENROUTER_API_KEY;
  if (!apiKey) {
    throw new Error("OPENROUTER_API_KEY is not configured");
  }

  return createOpenAI({
    baseURL: "https://openrouter.ai/api/v1",
    apiKey,
    headers: {
      "HTTP-Referer": env.NEXT_PUBLIC_APP_URL,
      "X-Title": "Persona",
    },
  });
}
