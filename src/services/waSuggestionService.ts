import "server-only";

import { generateObject } from "ai";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { redactPiiOptional } from "@/lib/piiRedact";
import { resolvePersonaForChat } from "@/lib/waPersonaResolve";
import {
  assertDailySuggestionCap,
  assertSuggestionCooldown,
} from "@/lib/waRateLimit";
import * as aiSettingsRepo from "@/repositories/aiSettingsRepo";
import * as waAuditService from "@/services/waAuditService";
import {
  buildWaSuggestionSystemPrompt,
  buildWaSuggestionSystemPromptGeneric,
  buildWaSuggestionUserPrompt,
} from "@/lib/waSuggestionPrompt";
import { resolvePersonaModel } from "@/lib/suggestionModel";
import { PROVIDER_ENV_KEYS, PROVIDER_LABELS } from "@/lib/providerConstants";
import { personaChunkRepo } from "@/repositories/personaChunkRepo";
import * as aiSuggestionRepo from "@/repositories/aiSuggestionRepo";
import * as waChatRepo from "@/repositories/waChatRepo";
import * as waMessageRepo from "@/repositories/waMessageRepo";
import { retrievePersonaChunks } from "@/services/personaRetrievalService";
import { usdForCompletion } from "@/lib/aiCost";
import { recordSuggestionForUser } from "@/services/usageService";
import type { AiSuggestion, WaMessage } from "@/schemas/wa";

export type EphemeralReplySuggestion = {
  context_summary: string;
  reply: string;
  persona_id: string | null;
  persona_name: string | null;
  model: string;
  target_message_id: string;
};

const ChatReplyOutputSchema = z.object({
  context_summary: z
    .string()
    .min(1)
    .max(500)
    .describe("Brief summary of the conversation and what they want"),
  reply: z
    .string()
    .min(1)
    .max(1000)
    .describe("One natural WhatsApp reply to the latest inbound message"),
});

async function requireChatAccess(chatId: string) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw new Error("Not authenticated");

  const chat = await waChatRepo.getChatById(supabase, chatId);
  if (!chat) throw new Error("Chat not found");

  const { data: account } = await supabase
    .from("wa_accounts")
    .select("user_id")
    .eq("id", chat.wa_account_id)
    .maybeSingle();

  if (!account || account.user_id !== user.id) throw new Error("Chat not found");

  return { supabase, user, chat };
}

function messageContent(msg: WaMessage): string {
  return msg.body?.trim() || msg.transcript?.trim() || "";
}

function isReadyForSuggestions(m: WaMessage): boolean {
  const hasContent = Boolean(
    messageContent(m) || (m.message_type === "image" && m.media_url),
  );
  if (!hasContent) return false;
  if (
    (m.message_type === "audio" && !m.transcript?.trim()) ||
    (m.message_type === "image" && !m.body?.trim() && m.media_url)
  ) {
    return false;
  }
  return true;
}

function findLatestInbound(history: WaMessage[]): WaMessage | null {
  for (let i = history.length - 1; i >= 0; i--) {
    const m = history[i];
    if (!m || m.from_me) continue;
    if (!isReadyForSuggestions(m)) continue;
    return m;
  }
  return null;
}

/** Last ready message in either direction — the anchor we draft the next message from. */
function findLatestReady(history: WaMessage[]): WaMessage | null {
  for (let i = history.length - 1; i >= 0; i--) {
    const m = history[i];
    if (!m || !isReadyForSuggestions(m)) continue;
    return m;
  }
  return null;
}

function assertReadyForSuggestions(latest: WaMessage) {
  const hasContent = Boolean(
    messageContent(latest) || (latest.message_type === "image" && latest.media_url),
  );
  if (!hasContent) {
    throw new Error("Message has no text content to suggest replies for");
  }
  if (
    (latest.message_type === "audio" && !latest.transcript?.trim()) ||
    (latest.message_type === "image" && !latest.body?.trim() && latest.media_url)
  ) {
    throw new Error("Media is still processing — try again in a few seconds");
  }
}

async function getUserAiPrefs(
  supabase: Awaited<ReturnType<typeof createClient>>,
  userId: string,
) {
  const settings = await aiSettingsRepo.getSettingsByUserId(supabase, userId);
  return {
    redactPii: settings?.redact_pii ?? true,
    dailyCap: settings?.daily_suggestion_cap ?? 200,
  };
}

async function buildSuggestionContext(
  supabase: Awaited<ReturnType<typeof createClient>>,
  userId: string,
  chat: { id: string; persona_id: string | null; wa_account_id: string },
  latest: WaMessage,
) {
  const { redactPii } = await getUserAiPrefs(supabase, userId);
  const persona = await resolvePersonaForChat(supabase, userId, chat);
  const agent = persona.agent;
  const resolved = resolvePersonaModel(agent);
  if (!resolved) {
    if (!agent) {
      throw new Error(
        "No persona assigned to this chat. Pick one in the chat header or set a default in AI settings.",
      );
    }
    const envKey = PROVIDER_ENV_KEYS[agent.provider];
    const label = PROVIDER_LABELS[agent.provider];
    throw new Error(
      `Persona "${agent.name}" uses ${label} but ${envKey} is not configured on the server.`,
    );
  }

  const query = messageContent(latest);
  let retrievedChunks: Awaited<ReturnType<typeof retrievePersonaChunks>> = [];
  if (agent && query) {
    const chunks = await personaChunkRepo.get(agent.id);
    retrievedChunks = retrievePersonaChunks(chunks, query);
  }

  return { persona, agent, resolved, retrievedChunks, redactPii };
}

export async function getResolvedPersonaForChat(chatId: string) {
  const { supabase, user, chat } = await requireChatAccess(chatId);
  const persona = await resolvePersonaForChat(supabase, user.id, chat);
  return {
    personaId: persona.agentId,
    personaName: persona.agentName,
    source: persona.source,
  };
}

export async function getSuggestionForChat(chatId: string): Promise<AiSuggestion | null> {
  await requireChatAccess(chatId);
  return aiSuggestionRepo.getSuggestionByChatId(chatId);
}

export async function generateSuggestionForChat(
  chatId: string,
  options?: { force?: boolean },
): Promise<AiSuggestion> {
  const { supabase, user, chat } = await requireChatAccess(chatId);

  if (!chat.ai_enabled) {
    throw new Error("AI suggestions are disabled for this chat");
  }

  if (chat.is_archived) {
    throw new Error("AI suggestions are disabled for archived chats");
  }

  const history = await waMessageRepo.listMessagesByChatId(supabase, chat.id, {
    limit: 30,
  });

  const latestInbound = findLatestInbound(history);
  if (!latestInbound) {
    throw new Error("No inbound messages to reply to yet");
  }

  // Anchor on the most recent message in either direction. When it's our own
  // message, we draft a follow-up to keep the conversation going instead of
  // waiting for them to reply.
  const anchor = findLatestReady(history) ?? latestInbound;
  const isFollowUp = anchor.from_me;
  assertReadyForSuggestions(anchor);

  const prefs = await getUserAiPrefs(supabase, user.id);
  if (options?.force) {
    await assertSuggestionCooldown(chatId);
  }
  await assertDailySuggestionCap(user.id, prefs.dailyCap);

  const existing = await aiSuggestionRepo.getSuggestionByChatId(chatId);
  if (
    existing &&
    !options?.force &&
    existing.latest_message_id === anchor.id &&
    existing.reply.trim()
  ) {
    return existing;
  }

  // Retrieval + language stay anchored on what they last said.
  const { persona, agent, resolved, retrievedChunks, redactPii } =
    await buildSuggestionContext(supabase, user.id, chat, latestInbound);

  const languageAnchor = messageContent(latestInbound);
  const mode = isFollowUp ? "follow_up" : "reply";

  const { object, usage } = await generateObject({
    model: resolved.model,
    schema: ChatReplyOutputSchema,
    system: agent
      ? buildWaSuggestionSystemPrompt(agent, retrievedChunks, languageAnchor)
      : buildWaSuggestionSystemPromptGeneric(languageAnchor),
    prompt: agent
      ? buildWaSuggestionUserPrompt(history, anchor, redactPii, { mode, languageAnchor })
      : isFollowUp
        ? `You sent the last message and they haven't replied yet. Draft a natural follow-up to keep the conversation going (don't repeat yourself).\n\nConversation:\n${history.map((m) => `${m.from_me ? "Me" : "Them"}: ${messageContent(m) || `[${m.message_type}]`}`).join("\n")}`
        : `Latest message:\n${redactPiiOptional(messageContent(latestInbound), redactPii)}\n\nConversation:\n${history.map((m) => `${m.from_me ? "Me" : "Them"}: ${messageContent(m) || `[${m.message_type}]`}`).join("\n")}`,
    temperature: agent?.temperature ?? 0.8,
  });

  const suggestion = await aiSuggestionRepo.upsertChatSuggestion(chatId, {
    latest_message_id: anchor.id,
    context_summary: object.context_summary,
    reply: object.reply,
    model: `${resolved.provider}/${resolved.modelId}`,
    persona_id: persona.agentId,
    persona_name: persona.agentName,
  });

  void waAuditService.logWaEvent(user.id, "suggestion_generated", {
    resourceType: "chat",
    resourceId: chatId,
    metadata: { latestMessageId: anchor.id, followUp: isFollowUp, personaId: persona.agentId },
  });

  void recordSuggestionForUser(
    user.id,
    usdForCompletion(resolved.provider, resolved.modelId, usage),
  );

  return suggestion;
}

export async function generateReplyForMessage(
  messageId: string,
): Promise<EphemeralReplySuggestion> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw new Error("Not authenticated");

  const target = await waMessageRepo.getMessageById(supabase, messageId);
  if (!target) throw new Error("Message not found");

  const { chat } = await requireChatAccess(target.chat_id);

  if (!chat.ai_enabled) {
    throw new Error("AI suggestions are disabled for this chat");
  }
  if (chat.is_archived) {
    throw new Error("AI suggestions are disabled for archived chats");
  }
  if (target.from_me) {
    throw new Error("Cannot draft a reply to your own message");
  }
  assertReadyForSuggestions(target);

  const prefs = await getUserAiPrefs(supabase, user.id);
  await assertDailySuggestionCap(user.id, prefs.dailyCap);

  // History up to and including the target message (oldest → newest).
  const fullHistory = await waMessageRepo.listMessagesByChatId(supabase, chat.id, {
    limit: 50,
  });
  const targetIdx = fullHistory.findIndex((m) => m.id === target.id);
  const history =
    targetIdx >= 0 ? fullHistory.slice(0, targetIdx + 1) : [...fullHistory, target];

  const { persona, agent, resolved, retrievedChunks, redactPii } =
    await buildSuggestionContext(supabase, user.id, chat, target);

  const latestText = messageContent(target);

  const { object } = await generateObject({
    model: resolved.model,
    schema: ChatReplyOutputSchema,
    system: agent
      ? buildWaSuggestionSystemPrompt(agent, retrievedChunks, latestText)
      : buildWaSuggestionSystemPromptGeneric(latestText),
    prompt: agent
      ? buildWaSuggestionUserPrompt(history, target, redactPii)
      : `Latest message:\n${redactPiiOptional(messageContent(target), redactPii)}\n\nConversation:\n${history.map((m) => `${m.from_me ? "Me" : "Them"}: ${messageContent(m) || `[${m.message_type}]`}`).join("\n")}`,
    temperature: agent?.temperature ?? 0.8,
  });

  void waAuditService.logWaEvent(user.id, "suggestion_generated", {
    resourceType: "message",
    resourceId: messageId,
    metadata: { chatId: chat.id, personaId: persona.agentId, ephemeral: true },
  });

  return {
    context_summary: object.context_summary,
    reply: object.reply,
    persona_id: persona.agentId,
    persona_name: persona.agentName,
    model: `${resolved.provider}/${resolved.modelId}`,
    target_message_id: target.id,
  };
}

export async function previewSuggestionsForChat(
  chatId: string,
  sampleMessage?: string,
): Promise<{
  context_summary: string;
  reply: string;
  personaId: string | null;
  personaName: string | null;
  personaSource: string;
  model: string;
}> {
  const { supabase, user, chat } = await requireChatAccess(chatId);
  const prefs = await getUserAiPrefs(supabase, user.id);

  const history = await waMessageRepo.listMessagesByChatId(supabase, chat.id, {
    limit: 30,
  });

  const latestInbound = [...history].reverse().find((m) => !m.from_me);
  const previewText = sampleMessage?.trim() || (latestInbound ? messageContent(latestInbound) : "");

  if (!previewText) {
    throw new Error("Provide a sample message or select a chat with inbound messages");
  }

  const syntheticLatest: WaMessage = latestInbound ?? {
    id: "preview",
    chat_id: chat.id,
    wa_message_id: "preview",
    from_me: false,
    body: previewText,
    media_url: null,
    media_mime: null,
    message_type: "text",
    quoted_wa_message_id: null,
    timestamp: new Date().toISOString(),
    status: "sent",
    transcript: null,
    translation_en: null,
    translated_lang: null,
    translated_at: null,
    created_at: new Date().toISOString(),
  };

  if (sampleMessage?.trim()) {
    syntheticLatest.body = sampleMessage.trim();
  }

  await assertDailySuggestionCap(user.id, prefs.dailyCap);

  const { persona, agent, resolved, retrievedChunks, redactPii } =
    await buildSuggestionContext(supabase, user.id, chat, syntheticLatest);

  const latestText = messageContent(syntheticLatest);

  const { object } = await generateObject({
    model: resolved.model,
    schema: ChatReplyOutputSchema,
    system: agent
      ? buildWaSuggestionSystemPrompt(agent, retrievedChunks, latestText)
      : buildWaSuggestionSystemPromptGeneric(latestText),
    prompt: agent
      ? buildWaSuggestionUserPrompt(history, syntheticLatest, redactPii)
      : `Latest message:\n${redactPiiOptional(previewText, redactPii)}`,
    temperature: agent?.temperature ?? 0.8,
  });

  void waAuditService.logWaEvent(user.id, "suggestion_preview", {
    resourceType: "chat",
    resourceId: chatId,
  });

  return {
    context_summary: object.context_summary,
    reply: object.reply,
    personaId: persona.agentId,
    personaName: persona.agentName,
    personaSource: persona.source,
    model: `${resolved.provider}/${resolved.modelId}`,
  };
}
