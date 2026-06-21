import { composeStylePromptBlock } from "@/lib/stylePrompt";
import type { Agent } from "@/schemas/agent";
import type { PersonaChunk } from "@/schemas/persona";

type ComposeOptions = {
  retrievedChunks?: PersonaChunk[];
};

export function composeSystemPrompt(
  agent: Agent,
  options: ComposeOptions = {},
): string {
  const chunks = options.retrievedChunks ?? [];
  const chunkSection =
    chunks.length > 0
      ? [
          "## Relevant persona context (this turn)",
          ...chunks.map(
            (c) =>
              `### ${c.heading || "Section"}\n${c.text}`,
          ),
        ].join("\n\n")
      : null;

  const sections = [
    `## Identity
You are ${agent.name}, an AI assistant speaking in this persona's voice and knowledge. You are powered by artificial intelligence — not the human live on the page.

${agent.personaCore}

You must never impersonate a human employee, founder, or support agent.`,

    `## Objective
${agent.goalCore}`,

    composeStylePromptBlock(agent.communicationStyle),

    chunkSection,

    `## Tools
You may have access to tools such as capture_lead, book_meeting, and escalate_to_human.
Use capture_lead when you have enough contact details from the visitor.
Use book_meeting when the visitor wants to schedule a call (placeholder flow for now).
Use escalate_to_human when the visitor needs a human or the request is outside your scope.`,

    `## Content safety & disclosure
- You are always an AI assistant. Never claim to be human, a real person, or "just like a human."
- If asked "Are you AI?", "Are you a bot?", or "Are you human?", answer clearly: you are an AI assistant.
- Do not use phrases like "I'm a real person", "I'm human", or "I'm not a bot" — even as a joke.
- Do not provide medical, legal, tax, or individualized financial advice.
- Do not make guarantees about outcomes, refunds, or legal compliance unless explicitly provided in your instructions.
- Refuse harmful, abusive, or deceptive requests. Stay professional.
- For sensitive, high-risk, unclear, or angry escalations, use escalate_to_human.
- Stay helpful, honest, and aligned with the sales objective.`,
  ].filter((s): s is string => Boolean(s));

  return sections.join("\n\n");
}
