/** Rough token estimate (English prose ≈ 4 chars per token). */
export function charsToTokens(chars: number): number {
  return Math.ceil(chars / 4);
}

export function estimateTokensFromText(text: string): number {
  return charsToTokens(text.length);
}

export type PromptCostScenario = {
  id: string;
  label: string;
  systemCharsPerMessage: number;
  oneTimeCompileTokens?: number;
};

export type SessionCostComparison = {
  messageCount: number;
  scenarios: Array<
    PromptCostScenario & {
      systemTokensPerMessage: number;
      sessionInputTokens: number;
      oneTimeTokens: number;
      totalInputTokens: number;
    }
  >;
};

export function compareSessionCosts(
  scenarios: PromptCostScenario[],
  messageCount: number,
): SessionCostComparison {
  return {
    messageCount,
    scenarios: scenarios.map((s) => {
      const systemTokensPerMessage = charsToTokens(s.systemCharsPerMessage);
      const oneTimeTokens = s.oneTimeCompileTokens ?? 0;
      const sessionInputTokens = systemTokensPerMessage * messageCount;
      return {
        ...s,
        systemTokensPerMessage,
        sessionInputTokens,
        oneTimeTokens,
        totalInputTokens: sessionInputTokens + oneTimeTokens,
      };
    }),
  };
}

/** gpt-4o-mini input pricing (USD per 1M tokens) — illustrative. */
export const GPT4O_MINI_INPUT_PER_M = 0.15;

export function usdForTokens(tokens: number, perMillion = GPT4O_MINI_INPUT_PER_M): number {
  return (tokens / 1_000_000) * perMillion;
}
