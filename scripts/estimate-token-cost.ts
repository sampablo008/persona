import { readFileSync } from "node:fs";
import { join } from "node:path";
import {
  compareSessionCosts,
  estimateTokensFromText,
  usdForTokens,
  type PromptCostScenario,
} from "../src/lib/tokenEstimate";
import {
  GOAL_CORE_MAX_CHARS,
  PERSONA_CORE_MAX_CHARS,
  PERSONA_CHUNK_MAX_CHARS,
  RAG_CHUNKS_PER_MESSAGE,
} from "../src/lib/personaConstants";
import { composeSystemPrompt } from "../src/services/promptService";
import { chunkPersonaRaw } from "../src/services/personaChunkService";
import { retrievePersonaChunks } from "../src/services/personaRetrievalService";
import type { Agent } from "../src/schemas/agent";
import { DEFAULT_COMMUNICATION_STYLE } from "../src/schemas/style";

import { fileURLToPath } from "node:url";

const ROOT = join(fileURLToPath(new URL(".", import.meta.url)), "..");

function load(name: string): string {
  return readFileSync(join(ROOT, name), "utf8");
}

function truncate(text: string, max: number): string {
  return text.length <= max ? text : text.slice(0, max);
}

function stubAgent(partial: Partial<Agent> & Pick<Agent, "personaRaw" | "personaCore" | "goal" | "goalCore">): Agent {
  const now = new Date().toISOString();
  return {
    id: "stub",
    name: "Anna Bodnar",
    provider: "openrouter",
    model: "openai/gpt-4o-mini",
    temperature: 0.7,
    tools: ["capture_lead"],
    greeting: "Hi",
    communicationStyle: DEFAULT_COMMUNICATION_STYLE,
    createdAt: now,
    updatedAt: now,
    ...partial,
  };
}

function fixedTemplateChars(agentName: string): number {
  return composeSystemPrompt(
    stubAgent({
      name: agentName,
      personaRaw: "",
      personaCore: "",
      goal: "",
      goalCore: "",
      tools: [],
    }),
    { retrievedChunks: [] },
  ).length;
}

function sampleCore(personaRaw: string): string {
  return truncate(personaRaw, PERSONA_CORE_MAX_CHARS);
}

function sampleGoalCore(goal: string): string {
  return truncate(goal, GOAL_CORE_MAX_CHARS);
}

function main() {
  const personaFull = load("persona.md");
  const goalFull = load("goal.md");
  const agentName = "Anna Bodnar";

  const personaCapped = truncate(personaFull, 4000);
  const goalCapped = truncate(goalFull, 2000);

  const personaCore = sampleCore(personaFull);
  const goalCore = sampleGoalCore(goalFull);
  const ragChars = PERSONA_CHUNK_MAX_CHARS * RAG_CHUNKS_PER_MESSAGE;

  const fixed = fixedTemplateChars(agentName);

  const currentCappedPrompt = composeSystemPrompt(
    stubAgent({
      name: agentName,
      personaRaw: personaCapped,
      personaCore: personaCapped,
      goal: goalCapped,
      goalCore: goalCapped,
    }),
    { retrievedChunks: [] },
  );

  const currentFullPrompt = composeSystemPrompt(
    stubAgent({
      name: agentName,
      personaRaw: personaFull,
      personaCore: personaFull,
      goal: goalFull,
      goalCore: goalFull,
    }),
    { retrievedChunks: [] },
  );

  const chunks = chunkPersonaRaw(personaFull);
  const sampleQuery =
    "Tell me about your trading style in Warsaw and how you coach crypto";
  const retrievedChunks = retrievePersonaChunks(chunks, sampleQuery);

  const newPromptNoRag = composeSystemPrompt(
    stubAgent({
      name: agentName,
      personaRaw: personaFull,
      personaCore,
      goal: goalFull,
      goalCore,
    }),
    { retrievedChunks: [] },
  );

  const newPromptWithRag = composeSystemPrompt(
    stubAgent({
      name: agentName,
      personaRaw: personaFull,
      personaCore,
      goal: goalFull,
      goalCore,
    }),
    { retrievedChunks },
  );

  const compileInputChars = personaFull.length + goalFull.length + 500;
  const compileOutputChars = personaCore.length + goalCore.length;

  const scenarios: PromptCostScenario[] = [
    {
      id: "current-capped",
      label: "Current (4k persona + 2k goal caps)",
      systemCharsPerMessage: currentCappedPrompt.length,
    },
    {
      id: "current-full",
      label: "Current if full docs in prompt (persona.md + goal.md)",
      systemCharsPerMessage: currentFullPrompt.length,
    },
    {
      id: "new-core-only",
      label: "After: personaCore + goalCore only (greeting / generic turn)",
      systemCharsPerMessage: newPromptNoRag.length,
      oneTimeCompileTokens:
        estimateTokensFromText("x".repeat(compileInputChars)) +
        estimateTokensFromText("x".repeat(compileOutputChars)),
    },
    {
      id: "new-with-rag",
      label: `After: core + RAG (${retrievedChunks.length} chunks on sample user question)`,
      systemCharsPerMessage: newPromptWithRag.length,
      oneTimeCompileTokens:
        estimateTokensFromText("x".repeat(compileInputChars)) +
        estimateTokensFromText("x".repeat(compileOutputChars)),
    },
  ];

  const messageCounts = [1, 10, 30];

  console.log("\n=== Persona platform — system prompt token cost ===\n");
  console.log(`Source files: persona.md (${personaFull.length} chars), goal.md (${goalFull.length} chars)`);
  console.log(`Fixed template overhead (no persona/goal body): ~${fixed} chars (~${estimateTokensFromText(" ".repeat(fixed))} tokens)\n`);

  for (const n of messageCounts) {
    const comparison = compareSessionCosts(scenarios, n);
    console.log(`--- ${n} chat message${n === 1 ? "" : "s"} (system prompt only, excl. user/assistant history) ---\n`);

    for (const row of comparison.scenarios) {
      const baseline = comparison.scenarios.find((s) => s.id === "current-full");
      const savings =
        baseline &&
        (row.id === "new-core-only" || row.id === "new-with-rag")
          ? Math.round((1 - row.totalInputTokens / baseline.totalInputTokens) * 100)
          : null;

      console.log(row.label);
      console.log(`  System prompt: ${row.systemCharsPerMessage.toLocaleString()} chars → ~${row.systemTokensPerMessage.toLocaleString()} tokens / message`);
      if (row.oneTimeTokens) {
        console.log(`  One-time compile (on agent save): ~${row.oneTimeTokens.toLocaleString()} tokens`);
      }
      console.log(`  Session input total: ~${row.totalInputTokens.toLocaleString()} tokens (~$${usdForTokens(row.totalInputTokens).toFixed(4)} @ gpt-4o-mini input)`);
      if (savings !== null) {
        console.log(`  vs full docs in prompt: ~${savings}% fewer tokens`);
      }
      console.log("");
    }
  }

  const full30 = compareSessionCosts(scenarios, 30).scenarios;
  const capped = full30.find((s) => s.id === "current-capped")!;
  const full = full30.find((s) => s.id === "current-full")!;
  const coreOnly = full30.find((s) => s.id === "new-core-only")!;
  const withRag = full30.find((s) => s.id === "new-with-rag")!;

  console.log("--- Summary (30 messages) ---\n");
  console.log(`Current capped:        ${capped.totalInputTokens.toLocaleString()} tokens  ($${usdForTokens(capped.totalInputTokens).toFixed(4)})`);
  console.log(`Current full docs:     ${full.totalInputTokens.toLocaleString()} tokens  ($${usdForTokens(full.totalInputTokens).toFixed(4)})`);
  console.log(`After (core only):     ${coreOnly.totalInputTokens.toLocaleString()} tokens  ($${usdForTokens(coreOnly.totalInputTokens).toFixed(4)})  [incl. compile]`);
  console.log(`After (core + RAG):    ${withRag.totalInputTokens.toLocaleString()} tokens  ($${usdForTokens(withRag.totalInputTokens).toFixed(4)})  [incl. compile]`);
  console.log(
    `\nPer-message vs full docs: core-only saves ${full.systemTokensPerMessage - coreOnly.systemTokensPerMessage} tokens/msg; with RAG saves ${full.systemTokensPerMessage - withRag.systemTokensPerMessage} tokens/msg\n`,
  );
}

main();
