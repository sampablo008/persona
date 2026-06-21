import type { Provider } from "@/schemas/enums";

export type TokenUsage = {
  inputTokens: number;
  outputTokens: number;
};

/** USD per 1M tokens (input / output). Illustrative list prices. */
const MODEL_PRICING_USD_PER_M: Record<string, { input: number; output: number }> = {
  "openai/gpt-4o-mini": { input: 0.15, output: 0.6 },
  "openai/gpt-4o": { input: 2.5, output: 10 },
  "anthropic/claude-3.5-haiku": { input: 0.8, output: 4 },
  "anthropic/claude-sonnet-4": { input: 3, output: 15 },
  "google/gemini-2.5-flash": { input: 0.15, output: 0.6 },
  "google/gemini-2.5-pro": { input: 1.25, output: 10 },
};

const DEFAULT_PRICING = MODEL_PRICING_USD_PER_M["openai/gpt-4o-mini"]!;

export function normalizeLanguageModelUsage(usage: unknown): TokenUsage {
  if (!usage || typeof usage !== "object") {
    return { inputTokens: 0, outputTokens: 0 };
  }
  const u = usage as Record<string, unknown>;
  const input =
    typeof u.inputTokens === "number"
      ? u.inputTokens
      : typeof u.promptTokens === "number"
        ? u.promptTokens
        : 0;
  const output =
    typeof u.outputTokens === "number"
      ? u.outputTokens
      : typeof u.completionTokens === "number"
        ? u.completionTokens
        : 0;
  return { inputTokens: input, outputTokens: output };
}

function pricingForModel(modelId: string) {
  return MODEL_PRICING_USD_PER_M[modelId] ?? DEFAULT_PRICING;
}

export function usdForTokenUsage(
  usage: TokenUsage,
  modelId: string,
): number {
  const { input, output } = pricingForModel(modelId);
  const inputCost = (usage.inputTokens / 1_000_000) * input;
  const outputCost = (usage.outputTokens / 1_000_000) * output;
  return inputCost + outputCost;
}

export function usdForCompletion(
  provider: Provider,
  modelId: string,
  usage: unknown,
): number {
  void provider;
  const tokens = normalizeLanguageModelUsage(usage);
  if (tokens.inputTokens === 0 && tokens.outputTokens === 0) {
    return 0;
  }
  return usdForTokenUsage(tokens, modelId);
}

export function formatUsd(amount: number): string {
  if (amount === 0) return "$0.00";
  if (amount < 0.01) {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD",
      minimumFractionDigits: 4,
      maximumFractionDigits: 4,
    }).format(amount);
  }
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount);
}
