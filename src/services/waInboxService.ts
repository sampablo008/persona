import "server-only";

import { createClient } from "@/lib/supabase/server";
import { isLikelyEnglish } from "@/lib/language";
import { isWithinTranslateWindow } from "@/lib/translationConstants";
import { resolvePersonaForChat } from "@/lib/waPersonaResolve";
import { assertWaSendRateLimit } from "@/lib/waRateLimit";
import { waWorkerFetch, isWaWorkerConfigured } from "@/lib/waWorker";
import { translateService } from "@/services/translateService";
import * as waAuditService from "@/services/waAuditService";
import * as waAccountRepo from "@/repositories/waAccountRepo";
import * as waChatRepo from "@/repositories/waChatRepo";
import * as waContactRepo from "@/repositories/waContactRepo";
import * as waMessageRepo from "@/repositories/waMessageRepo";
import type { WaChat, WaMessage, UpdateWaChatInput } from "@/schemas/wa";

async function requireUser() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw new Error("Not authenticated");
  return { supabase, user };
}

async function requireChatAccess(chatId: string) {
  const { supabase, user } = await requireUser();
  const chat = await waChatRepo.getChatById(supabase, chatId);
  if (!chat) throw new Error("Chat not found");

  const account = await waAccountRepo.getAccountById(supabase, chat.wa_account_id);
  if (!account || account.user_id !== user.id) throw new Error("Chat not found");

  return { supabase, user, chat, account };
}

export async function listChatsForAccount(
  accountId: string,
  search?: string,
): Promise<WaChat[]> {
  const { supabase, user } = await requireUser();
  const account = await waAccountRepo.getAccountById(supabase, accountId);
  if (!account || account.user_id !== user.id) throw new Error("Account not found");

  const [chats, contacts] = await Promise.all([
    waChatRepo.listChatsByAccountId(supabase, accountId, 500),
    waContactRepo.listContactsByAccountId(supabase, accountId),
  ]);

  const contactByJid = new Map(contacts.map((c) => [c.jid, c]));
  const enriched = chats.map((chat) => {
    const contact = contactByJid.get(chat.jid);
    return {
      ...chat,
      contact_name: contact?.name ?? null,
      contact_push_name: contact?.push_name ?? null,
      contact_avatar_url: contact?.avatar_url ?? null,
    };
  });

  if (!search?.trim()) return enriched;

  const q = search.trim().toLowerCase();
  return enriched.filter(
    (c) =>
      c.title?.toLowerCase().includes(q) ||
      c.contact_name?.toLowerCase().includes(q) ||
      c.contact_push_name?.toLowerCase().includes(q) ||
      c.jid.toLowerCase().includes(q) ||
      c.last_message_preview?.toLowerCase().includes(q),
  );
}

export async function listMessagesForChat(
  chatId: string,
  options?: { limit?: number; before?: string },
): Promise<WaMessage[]> {
  const { supabase, chat } = await requireChatAccess(chatId);
  return waMessageRepo.listMessagesByChatId(supabase, chat.id, options);
}

export type MessageTranslation = { translation_en: string; translated_lang: string };

/**
 * Translate a batch of inbound messages and persist the result on each row, so
 * the work happens at most once per message — ever. English messages are stored
 * as-is (translated_lang = 'en', no LLM). Non-English messages go through ONE
 * batched LLM call. Already-translated or outbound ids are skipped.
 *
 * Returns id -> translation for the ids that were (or already are) translated.
 */
export async function translateChatMessages(
  chatId: string,
  messageIds: string[],
): Promise<Record<string, MessageTranslation>> {
  const { supabase, user, chat } = await requireChatAccess(chatId);

  const rows = await waMessageRepo.getMessagesByIds(supabase, chat.id, messageIds.slice(0, 100));
  const candidates = rows
    .filter((m) => !m.from_me && m.translation_en == null && isWithinTranslateWindow(m.timestamp))
    .map((m) => ({ id: m.id, text: (m.body ?? m.transcript ?? "").trim() }))
    .filter((c) => c.text.length > 0);

  if (candidates.length === 0) return {};

  const result: Record<string, MessageTranslation> = {};
  const updates: { id: string; translation_en: string; translated_lang: string }[] = [];

  const foreign: { id: string; text: string }[] = [];
  for (const c of candidates) {
    if (isLikelyEnglish(c.text)) {
      const t: MessageTranslation = { translation_en: c.text, translated_lang: "en" };
      result[c.id] = t;
      updates.push({ id: c.id, ...t });
    } else {
      foreign.push(c);
    }
  }

  if (foreign.length > 0) {
    const persona = await resolvePersonaForChat(supabase, user.id, chat);
    if (persona.agent) {
      const translated = await translateService.translateMany(foreign, persona.agent);
      for (const f of foreign) {
        const en = translated.get(f.id);
        if (!en) continue; // left null — a later batch can retry
        const t: MessageTranslation = { translation_en: en, translated_lang: "non-en" };
        result[f.id] = t;
        updates.push({ id: f.id, ...t });
      }
    }
  }

  if (updates.length > 0) await waMessageRepo.setTranslations(supabase, updates);
  return result;
}

export async function markChatRead(chatId: string): Promise<void> {
  const { supabase, chat } = await requireChatAccess(chatId);

  await waChatRepo.updateChat(supabase, chat.id, { unread_count: 0 });

  if (isWaWorkerConfigured()) {
    try {
      await waWorkerFetch(`/accounts/${chat.wa_account_id}/read`, {
        method: "POST",
        body: JSON.stringify({ jid: chat.jid }),
      });
    } catch {
      // Worker offline — DB unread still cleared
    }
  }
}

export async function sendChatMessage(
  chatId: string,
  text: string,
  options?: { replyToMessageId?: string },
) {
  const { supabase, user, chat } = await requireChatAccess(chatId);

  if (chat.is_archived) {
    throw new Error("Cannot send messages to archived chats");
  }

  if (!isWaWorkerConfigured()) {
    throw new Error("WhatsApp worker is not configured");
  }

  await assertWaSendRateLimit(chat.wa_account_id);

  let quoted:
    | { waMessageId: string; fromMe: boolean; body?: string }
    | undefined;

  if (options?.replyToMessageId) {
    const target = await waMessageRepo.getMessageById(supabase, options.replyToMessageId);
    if (!target || target.chat_id !== chat.id) {
      throw new Error("Quoted message not found in this chat");
    }
    quoted = {
      waMessageId: target.wa_message_id,
      fromMe: target.from_me,
      body: target.body ?? target.transcript ?? undefined,
    };
  }

  const result = await waWorkerFetch<{ waMessageId: string }>(
    `/accounts/${chat.wa_account_id}/send`,
    {
      method: "POST",
      body: JSON.stringify({ jid: chat.jid, text, quoted }),
    },
  );

  void waAuditService.logWaEvent(user.id, "message_sent", {
    resourceType: "chat",
    resourceId: chatId,
    metadata: {
      waAccountId: chat.wa_account_id,
      jid: chat.jid,
      quotedWaMessageId: quoted?.waMessageId,
    },
  });

  return result;
}

async function enrichChat(
  supabase: Awaited<ReturnType<typeof requireUser>>["supabase"],
  chat: WaChat,
): Promise<WaChat> {
  const contact = await waContactRepo.getContactByJid(supabase, chat.wa_account_id, chat.jid);
  if (!contact) return chat;
  return {
    ...chat,
    contact_name: contact.name,
    contact_push_name: contact.push_name,
    contact_avatar_url: contact.avatar_url,
  };
}

export async function getChatForUser(chatId: string): Promise<WaChat | null> {
  try {
    const { supabase, chat } = await requireChatAccess(chatId);
    return enrichChat(supabase, chat);
  } catch {
    return null;
  }
}

export async function updateChatSettings(
  chatId: string,
  input: UpdateWaChatInput,
): Promise<WaChat> {
  const { supabase, user, chat } = await requireChatAccess(chatId);
  const updated = await waChatRepo.updateChat(supabase, chat.id, input);

  if (input.is_archived !== undefined && input.is_archived !== chat.is_archived) {
    void waAuditService.logWaEvent(user.id, "chat_archived", {
      resourceType: "chat",
      resourceId: chatId,
      metadata: { archived: input.is_archived },
    });
  }

  return updated;
}
