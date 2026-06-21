import "server-only";

import { generateText } from "ai";
import {
  GOAL_CORE_MAX_CHARS,
  PERSONA_CORE_MAX_CHARS,
} from "@/lib/personaConstants";
import { logger } from "@/lib/logger";
import { isProviderConfigured } from "@/lib/providerEnv";
import { getModel } from "@/lib/providers";
import type { Provider } from "@/schemas/enums";

function truncate(text: string, max: number): string {
  return text.length <= max ? text : `${text.slice(0, max - 1)}…`;
}

const COMPILE_TIMEOUT_MS = 25_000;

function fallbackCompile(personaRaw: string, goal: string) {
  return {
    personaCore: truncate(personaRaw.trim(), PERSONA_CORE_MAX_CHARS),
    goalCore: truncate(goal.trim(), GOAL_CORE_MAX_CHARS),
  };
}

function withCompileTimeout<T>(
  promise: Promise<T>,
  onTimeout: () => T,
): Promise<T> {
  return new Promise((resolve) => {
    const timer = setTimeout(() => {
      logger.info("persona_compile_fallback", { reason: "timeout" });
      resolve(onTimeout());
    }, COMPILE_TIMEOUT_MS);

    promise
      .then((value) => {
        clearTimeout(timer);
        resolve(value);
      })
      .catch(() => {
        clearTimeout(timer);
        resolve(onTimeout());
      });
  });
}

const COMPILE_SYSTEM = `You compress persona and sales-goal documents for an AI chat system prompt.

Output EXACTLY two markdown sections with these headers (no other preamble):

## Persona Core
- Voice, tone, and how to speak (with 3-5 example phrases)
- 12-18 immutable facts (name, role, location, style, red lines)
- What never to invent
- Max ~550 words

## Goal Core
- Sales objective and phases in brief bullets
- Key phrases and objection patterns
- Max ~250 words

Be dense and actionable. Preserve distinctive voice. Do not add disclaimers.`;

export const personaCompileService = {
  async compile(input: {
    name: string;
    personaRaw: string;
    goal: string;
    provider: Provider;
    model: string;
  }): Promise<{ personaCore: string; goalCore: string }> {
    if (!isProviderConfigured(input.provider)) {
      logger.info("persona_compile_fallback", { reason: "provider_not_configured" });
      return fallbackCompile(input.personaRaw, input.goal);
    }

    const fallback = () => fallbackCompile(input.personaRaw, input.goal);

    return withCompileTimeout(
      (async () => {
        try {
          const result = await generateText({
            model: getModel(input.provider, input.model),
            system: COMPILE_SYSTEM,
            prompt: `Agent name: ${input.name}\n\n--- PERSONA DOCUMENT ---\n${input.personaRaw}\n\n--- GOAL DOCUMENT ---\n${input.goal}`,
            maxOutputTokens: 2048,
          });

          const text = result.text.trim();
          const personaMatch = text.match(
            /## Persona Core\s*([\s\S]*?)(?=## Goal Core|$)/i,
          );
          const goalMatch = text.match(/## Goal Core\s*([\s\S]*?)$/i);

          const personaCore = truncate(
            (personaMatch?.[1] ?? text).trim(),
            PERSONA_CORE_MAX_CHARS,
          );
          const goalCore = truncate(
            (goalMatch?.[1] ?? input.goal).trim(),
            GOAL_CORE_MAX_CHARS,
          );

          if (!personaCore || !goalCore) {
            return fallback();
          }

          return { personaCore, goalCore };
        } catch (err) {
          logger.error("persona_compile_error", {
            message: err instanceof Error ? err.message : "Unknown error",
          });
          return fallback();
        }
      })(),
      fallback,
    );
  },
};
