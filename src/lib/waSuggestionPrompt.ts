import { buildReplyLanguageRules } from "@/lib/language";
import { composeStylePromptBlock } from "@/lib/stylePrompt";
import { redactPiiOptional } from "@/lib/piiRedact";
import type { Agent } from "@/schemas/agent";
import type { PersonaChunk } from "@/schemas/persona";
import type { WaMessage } from "@/schemas/wa";

function formatHistory(messages: WaMessage[], redactPii: boolean): string {
  return messages
    .map((m) => {
      const role = m.from_me ? "Me" : "Them";
      const raw =
        m.body ??
        m.transcript ??
        (m.message_type === "audio" ? "[voice note]" : `[${m.message_type}]`);
      const text = redactPiiOptional(raw, redactPii);
      return `${role}: ${text}`;
    })
    .join("\n");
}

export function buildWaSuggestionSystemPrompt(
  agent: Agent,
  retrievedChunks: PersonaChunk[] = [],
  latestInbound = "",
): string {
  const styleBlock = composeStylePromptBlock(agent.communicationStyle);

  const chunkSection =
    retrievedChunks.length > 0
      ? [
          "## Relevant persona knowledge (this conversation)",
          ...retrievedChunks.map(
            (c) => `### ${c.heading || "Section"}\n${c.text}`,
          ),
        ].join("\n\n")
      : null;

  return `You help a human operator reply on WhatsApp in a specific persona voice.

## Persona
${agent.personaCore}

## Objective
${agent.goalCore}

${styleBlock}

${chunkSection ? `${chunkSection}\n\n` : ""}## Rules
- Read the full conversation, summarize the situation briefly, then write ONE natural reply to their latest message.
- Match the persona voice. Sound human on WhatsApp — concise, 1–3 short sentences.
- No markdown or meta commentary in the reply.
- Do not claim to be AI in the suggested message.
${latestInbound ? `\n## Language\n${buildReplyLanguageRules(latestInbound)}` : ""}`;
}

export function buildWaSuggestionSystemPromptGeneric(latestInbound = ""): string {
  const languageBlock = latestInbound
    ? `\n\n## Language\n${buildReplyLanguageRules(latestInbound)}`
    : "";

  return `You help draft WhatsApp replies for a human operator.
Read the conversation, summarize it briefly, then write ONE natural reply to the latest inbound message.
Return JSON with context_summary and reply.${languageBlock}`;
}

export function buildWaSuggestionUserPrompt(
  history: WaMessage[],
  latestMessage: WaMessage,
  redactPii = true,
): string {
  const raw =
    latestMessage.body ?? latestMessage.transcript ?? `[${latestMessage.message_type}]`;
  const latestText = redactPiiOptional(raw, redactPii);

  const languageRules = buildReplyLanguageRules(raw);

  return `## Conversation (oldest to newest)
${formatHistory(history, redactPii)}

## Latest inbound message to reply to
Them: ${latestText}

## Language
${languageRules}

Return JSON:
- context_summary: 1–2 sentences in English summarizing what this chat is about and what they want now
- reply: one WhatsApp message the operator should send next (match their language per rules above)`;
}
