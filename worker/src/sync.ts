import type { proto, WAMessage } from "@whiskeysockets/baileys";
import { getContentType, normalizeMessageContent } from "@whiskeysockets/baileys";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { WaMessageType, WaMessageStatus, WorkerDatabase } from "./supabase.js";

function messageTimestampIso(msg: WAMessage): string {
  const ts = msg.messageTimestamp;
  const ms = typeof ts === "number" ? ts * 1000 : Number(ts) * 1000;
  return new Date(ms).toISOString();
}

function mapMessageType(message: proto.IMessage | null | undefined): WaMessageType {
  if (!message) return "other";
  const type = getContentType(message);
  switch (type) {
    case "conversation":
    case "extendedTextMessage":
      return "text";
    case "imageMessage":
      return "image";
    case "audioMessage":
      return "audio";
    case "videoMessage":
      return "video";
    case "documentMessage":
      return "document";
    case "stickerMessage":
      return "sticker";
    case "reactionMessage":
      return "reaction";
    default:
      return "other";
  }
}

function extractBody(message: proto.IMessage | null | undefined): string | null {
  if (!message) return null;
  if (message.conversation) return message.conversation;
  if (message.extendedTextMessage?.text) return message.extendedTextMessage.text;
  if (message.imageMessage?.caption) return message.imageMessage.caption;
  if (message.videoMessage?.caption) return message.videoMessage.caption;
  if (message.documentMessage?.caption) return message.documentMessage.caption;
  if (message.reactionMessage?.text) return message.reactionMessage.text;
  return null;
}

function isPhoneLike(value: string): boolean {
  const trimmed = value.trim();
  if (!trimmed) return false;
  const digits = trimmed.replace(/\D/g, "");
  return digits.length >= 8 && /^[\d\s+\-()]+$/.test(trimmed);
}

export async function upsertChatFromMessage(
  supabase: SupabaseClient<WorkerDatabase>,
  waAccountId: string,
  msg: WAMessage,
) {
  const jid = msg.key.remoteJid;
  if (!jid) return null;

  const body = extractBody(msg.message ?? undefined);
  const preview = body?.slice(0, 500) ?? `[${mapMessageType(msg.message ?? undefined)}]`;
  const isGroup = jid.endsWith("@g.us");
  const fromMe = Boolean(msg.key.fromMe);
  const pushName = typeof msg.pushName === "string" ? msg.pushName.trim() : null;

  if (!isGroup && pushName) {
    await upsertContact(supabase, waAccountId, {
      id: jid,
      notify: pushName,
    });
  }

  const { data: existing } = await supabase
    .from("wa_chats")
    .select("id, unread_count")
    .eq("wa_account_id", waAccountId)
    .eq("jid", jid)
    .maybeSingle();

  const unread_count = fromMe
    ? (existing?.unread_count ?? 0)
    : (existing?.unread_count ?? 0) + 1;

  const { data: chat, error } = await supabase
    .from("wa_chats")
    .upsert(
      {
        wa_account_id: waAccountId,
        jid,
        is_group: isGroup,
        last_message_at: messageTimestampIso(msg),
        last_message_preview: preview,
        unread_count,
      },
      { onConflict: "wa_account_id,jid" },
    )
    .select("id")
    .single();

  if (error) throw new Error(error.message);

  if (!isGroup && pushName) {
    const { data: row } = await supabase
      .from("wa_chats")
      .select("title")
      .eq("id", chat.id)
      .maybeSingle();
    const title = row?.title?.trim();
    if (!title || isPhoneLike(title)) {
      await supabase.from("wa_chats").update({ title: pushName }).eq("id", chat.id);
    }
  }

  return chat.id as string;
}

export async function upsertMessage(
  supabase: SupabaseClient<WorkerDatabase>,
  chatId: string,
  msg: WAMessage,
  status: WaMessageStatus = "sent",
): Promise<{ id: string; message_type: WaMessageType } | null> {
  const waMessageId = msg.key.id;
  const remoteJid = msg.key.remoteJid;
  if (!waMessageId || !remoteJid) return null;

  // Unwrap ephemeral/viewOnce/deviceSent envelopes so disappearing-message and
  // view-once chats resolve to their real type/body instead of falling to "other".
  const content = normalizeMessageContent(msg.message ?? undefined);
  const message_type = mapMessageType(content);

  const { data, error } = await supabase
    .from("wa_messages")
    .upsert(
      {
        chat_id: chatId,
        wa_message_id: waMessageId,
        from_me: Boolean(msg.key.fromMe),
        body: extractBody(content),
        message_type,
        quoted_wa_message_id: content?.extendedTextMessage?.contextInfo?.stanzaId ?? null,
        timestamp: messageTimestampIso(msg),
        status,
      },
      { onConflict: "chat_id,wa_message_id" },
    )
    .select("id, message_type")
    .single();

  if (error) throw new Error(error.message);
  return { id: data.id as string, message_type };
}

export async function updateMessageStatus(
  supabase: SupabaseClient<WorkerDatabase>,
  chatId: string,
  waMessageId: string,
  status: WaMessageStatus,
) {
  const { error } = await supabase
    .from("wa_messages")
    .update({ status })
    .eq("chat_id", chatId)
    .eq("wa_message_id", waMessageId);

  if (error) throw new Error(error.message);
}

export async function upsertContact(
  supabase: SupabaseClient<WorkerDatabase>,
  waAccountId: string,
  contact: { id?: string | null; notify?: string | null; name?: string | null },
) {
  const jid = contact.id;
  if (!jid) return;

  const { error } = await supabase.from("wa_contacts").upsert(
    {
      wa_account_id: waAccountId,
      jid,
      push_name: contact.notify ?? null,
      name: contact.name ?? null,
    },
    { onConflict: "wa_account_id,jid" },
  );

  if (error) throw new Error(error.message);
}
