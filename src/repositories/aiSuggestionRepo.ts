import "server-only";

import { randomUUID } from "crypto";
import { redisGetSafe, redisSetObjectSafe } from "@/lib/redis";
import { WA_SUGGESTION_TTL_SECONDS } from "@/lib/waConstants";
import type { AiSuggestion } from "@/schemas/wa";

type StoredSuggestion = AiSuggestion & {
  /** Legacy per-message cache */
  message_id?: string;
  suggestions?: string[];
};

function suggestionKey(chatId: string): string {
  return `wa:suggestion:chat:${chatId}`;
}

function normalizeStored(raw: unknown): AiSuggestion | null {
  if (!raw || typeof raw !== "object") return null;
  const row = raw as StoredSuggestion;

  const chatId = row.chat_id;
  if (!chatId) return null;

  const reply =
    row.reply?.trim() ||
    (Array.isArray(row.suggestions) ? row.suggestions[0]?.trim() : "") ||
    "";

  if (!reply) return null;

  return {
    id: row.id ?? randomUUID(),
    chat_id: chatId,
    latest_message_id: row.latest_message_id ?? row.message_id ?? null,
    context_summary: row.context_summary ?? null,
    reply,
    model: row.model ?? null,
    persona_id: row.persona_id ?? null,
    persona_name: row.persona_name ?? null,
    created_at: row.created_at ?? new Date().toISOString(),
  };
}

async function read(chatId: string): Promise<AiSuggestion | null> {
  const raw = await redisGetSafe<StoredSuggestion>(suggestionKey(chatId));
  return normalizeStored(raw);
}

async function write(record: AiSuggestion): Promise<AiSuggestion> {
  await redisSetObjectSafe(suggestionKey(record.chat_id), record, {
    ex: WA_SUGGESTION_TTL_SECONDS,
  });
  return record;
}

export async function getSuggestionByChatId(chatId: string): Promise<AiSuggestion | null> {
  return read(chatId);
}

export async function upsertChatSuggestion(
  chatId: string,
  input: {
    latest_message_id: string;
    context_summary: string;
    reply: string;
    model?: string;
    persona_id?: string | null;
    persona_name?: string | null;
  },
): Promise<AiSuggestion> {
  const existing = await read(chatId);
  const record: AiSuggestion = {
    id: existing?.id ?? randomUUID(),
    chat_id: chatId,
    latest_message_id: input.latest_message_id,
    context_summary: input.context_summary,
    reply: input.reply,
    model: input.model ?? existing?.model ?? null,
    persona_id: input.persona_id ?? existing?.persona_id ?? null,
    persona_name: input.persona_name ?? existing?.persona_name ?? null,
    created_at: existing?.created_at ?? new Date().toISOString(),
  };
  return write(record);
}
