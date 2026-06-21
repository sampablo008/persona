import "server-only";

import { createClient } from "@/lib/supabase/server";
import { assertWaSendRateLimit } from "@/lib/waRateLimit";
import { waWorkerFetch, isWaWorkerConfigured } from "@/lib/waWorker";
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
    waChatRepo.listChatsByAccountId(supabase, accountId, 100),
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
