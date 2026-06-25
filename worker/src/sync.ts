import type { Chat, Contact, LIDMapping, proto, WAMessage } from "@whiskeysockets/baileys";
import { getContentType, normalizeMessageContent } from "@whiskeysockets/baileys";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { WaMessageType, WaMessageStatus, WorkerDatabase } from "./supabase.js";

/** Coerce a protobuf timestamp (number | Long | string) to unix seconds. */
function toUnixSeconds(value: unknown): number | null {
  if (value == null) return null;
  if (typeof value === "number") return value;
  if (typeof value === "string") {
    const n = Number(value);
    return Number.isFinite(n) ? n : null;
  }
  // protobufjs Long
  const maybeLong = value as { toNumber?: () => number };
  if (typeof maybeLong.toNumber === "function") return maybeLong.toNumber();
  const n = Number(value);
  return Number.isFinite(n) ? n : null;
}

function messageTimestampIso(msg: WAMessage): string {
  const seconds = toUnixSeconds(msg.messageTimestamp) ?? 0;
  return new Date(seconds * 1000).toISOString();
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
  // Plain + rich text
  if (message.conversation) return message.conversation;
  if (message.extendedTextMessage?.text) return message.extendedTextMessage.text;
  // Media captions / filenames
  if (message.imageMessage?.caption) return message.imageMessage.caption;
  if (message.videoMessage?.caption) return message.videoMessage.caption;
  if (message.documentMessage?.caption) return message.documentMessage.caption;
  if (message.documentMessage?.fileName) return message.documentMessage.fileName;
  if (message.reactionMessage?.text) return message.reactionMessage.text;
  // Interactive replies (buttons / lists / templates)
  if (message.buttonsResponseMessage?.selectedDisplayText)
    return message.buttonsResponseMessage.selectedDisplayText;
  if (message.listResponseMessage?.title) return message.listResponseMessage.title;
  if (message.templateButtonReplyMessage?.selectedDisplayText)
    return message.templateButtonReplyMessage.selectedDisplayText;
  // Interactive senders
  if (message.buttonsMessage?.contentText) return message.buttonsMessage.contentText;
  if (message.listMessage?.description) return message.listMessage.description;
  if (message.templateMessage?.hydratedTemplate?.hydratedContentText)
    return message.templateMessage.hydratedTemplate.hydratedContentText;
  if (message.interactiveMessage?.body?.text) return message.interactiveMessage.body.text;
  // Polls
  if (message.pollCreationMessage?.name) return `Poll: ${message.pollCreationMessage.name}`;
  if (message.pollCreationMessageV2?.name) return `Poll: ${message.pollCreationMessageV2.name}`;
  if (message.pollCreationMessageV3?.name) return `Poll: ${message.pollCreationMessageV3.name}`;
  // Location
  if (message.locationMessage) return "Location";
  if (message.liveLocationMessage) return "Live location";
  // Contacts
  if (message.contactMessage?.displayName)
    return `Contact: ${message.contactMessage.displayName}`;
  if (message.contactsArrayMessage?.displayName)
    return `Contact: ${message.contactsArrayMessage.displayName}`;
  // Deleted / revoked
  if (message.protocolMessage?.type === 0) return "This message was deleted";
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
  jidOverride?: string,
) {
  const jid = jidOverride ?? msg.key.remoteJid;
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

// ---------------------------------------------------------------------------
// History sync (messaging-history.set) — bulk backfill of the user's existing
// WhatsApp chat list, contacts, and past messages. Batched to avoid N+1.
// ---------------------------------------------------------------------------

const UPSERT_CHUNK = 500;

function chunk<T>(arr: T[], size: number): T[][] {
  const out: T[][] = [];
  for (let i = 0; i < arr.length; i += size) out.push(arr.slice(i, i + size));
  return out;
}

/** Flatten top-level history messages + the messages nested inside each chat. */
function collectHistoryMessages(chats: Chat[], messages: WAMessage[]): WAMessage[] {
  const out: WAMessage[] = [...messages];
  for (const chat of chats) {
    for (const entry of chat.messages ?? []) {
      if (entry?.message) out.push(entry.message as WAMessage);
    }
  }
  return out;
}

type ParsedMessage = {
  jid: string;
  row: Record<string, unknown>;
  seconds: number;
  preview: string;
};

function parseHistoryMessage(msg: WAMessage): ParsedMessage | null {
  const waMessageId = msg.key?.id;
  const jid = msg.key?.remoteJid;
  if (!waMessageId || !jid) return null;

  const content = normalizeMessageContent(msg.message ?? undefined);
  const message_type = mapMessageType(content);
  const body = extractBody(content);
  const seconds = toUnixSeconds(msg.messageTimestamp) ?? 0;
  const fromMe = Boolean(msg.key.fromMe);

  return {
    jid,
    seconds,
    preview: body?.slice(0, 500) ?? `[${message_type}]`,
    row: {
      wa_message_id: waMessageId,
      from_me: fromMe,
      body,
      message_type,
      quoted_wa_message_id: content?.extendedTextMessage?.contextInfo?.stanzaId ?? null,
      timestamp: new Date(seconds * 1000).toISOString(),
      status: fromMe ? "read" : "delivered",
    },
  };
}

/**
 * Build a lid→pn jid resolver from the chunk's own data, falling back to the
 * socket's LID mapping store for any unresolved @lid jids. WhatsApp's LID
 * migration gives the same person both an @lid and an @s.whatsapp.net jid;
 * collapsing to the PN jid prevents duplicate chats for one contact.
 */
async function buildLidResolver(
  chats: Chat[],
  contacts: Contact[],
  parsed: ParsedMessage[],
  lidPnMappings: LIDMapping[],
  getPNsForLIDs?: (lids: string[]) => Promise<LIDMapping[] | null>,
): Promise<(jid: string) => string> {
  const lidToPn = new Map<string, string>();
  const add = (lid?: string | null, pn?: string | null) => {
    if (lid?.endsWith("@lid") && pn?.endsWith("@s.whatsapp.net")) lidToPn.set(lid, pn);
  };

  for (const m of lidPnMappings) add(m.lid, m.pn);
  for (const c of contacts) {
    add(c.lid ?? (c.id?.endsWith("@lid") ? c.id : undefined), c.phoneNumber);
  }
  for (const ch of chats) {
    add(ch.lidJid ?? (ch.id?.endsWith("@lid") ? ch.id : undefined), ch.pnJid);
  }

  // Any @lid jid still unmapped → ask the socket's mapping store (batched).
  const unresolved = new Set<string>();
  const consider = (j?: string | null) => {
    if (j?.endsWith("@lid") && !lidToPn.has(j)) unresolved.add(j);
  };
  chats.forEach((c) => consider(c.id));
  contacts.forEach((c) => consider(c.id));
  parsed.forEach((m) => consider(m.jid));

  if (getPNsForLIDs && unresolved.size > 0) {
    try {
      const res = await getPNsForLIDs([...unresolved]);
      for (const m of res ?? []) add(m.lid, m.pn);
    } catch {
      // best-effort — unmapped lids stay as-is
    }
  }

  return (jid: string) => (jid.endsWith("@lid") ? lidToPn.get(jid) ?? jid : jid);
}

/**
 * Ingest one messaging-history.set chunk: contacts → chats → messages.
 * Idempotent (upsert on natural keys), so re-delivered chunks are safe.
 * All jids are normalized to PN form to collapse @lid duplicates.
 */
export async function applyHistorySync(
  supabase: SupabaseClient<WorkerDatabase>,
  waAccountId: string,
  payload: {
    chats: Chat[];
    contacts: Contact[];
    messages: WAMessage[];
    lidPnMappings?: LIDMapping[];
  },
  getPNsForLIDs?: (lids: string[]) => Promise<LIDMapping[] | null>,
): Promise<{ chats: number; contacts: number; messages: number }> {
  const { chats, contacts } = payload;

  // Parse messages first (raw jids), then resolve all @lid jids to PN.
  const parsed = collectHistoryMessages(chats, payload.messages)
    .map(parseHistoryMessage)
    .filter((m): m is ParsedMessage => m !== null);

  const normalize = await buildLidResolver(
    chats,
    contacts,
    parsed,
    payload.lidPnMappings ?? [],
    getPNsForLIDs,
  );

  // 1. Contacts — only rows that carry a name/notify (avoid nulling existing).
  const contactRowByJid = new Map<string, { wa_account_id: string; jid: string; name: string | null; push_name: string | null }>();
  for (const c of contacts) {
    if (!c.id || (!c.name && !c.notify)) continue;
    const jid = normalize(c.id);
    contactRowByJid.set(jid, {
      wa_account_id: waAccountId,
      jid,
      name: c.name ?? null,
      push_name: c.notify ?? null,
    });
  }
  const contactRows = [...contactRowByJid.values()];
  for (const batch of chunk(contactRows, UPSERT_CHUNK)) {
    const { error } = await supabase
      .from("wa_contacts")
      .upsert(batch, { onConflict: "wa_account_id,jid" });
    if (error) throw new Error(error.message);
  }

  // 2. Group newest message per (normalized) jid for chat preview/timestamp.
  const newestByJid = new Map<string, { seconds: number; preview: string }>();
  for (const m of parsed) {
    const jid = normalize(m.jid);
    const prev = newestByJid.get(jid);
    if (!prev || m.seconds > prev.seconds) {
      newestByJid.set(jid, { seconds: m.seconds, preview: m.preview });
    }
  }

  // 3. Chats — union of history chats + any jid seen in messages, normalized.
  const chatMetaByJid = new Map<string, Chat>();
  for (const c of chats) if (c.id) chatMetaByJid.set(normalize(c.id), c);
  const allJids = new Set<string>([...chatMetaByJid.keys(), ...newestByJid.keys()]);

  const chatRows = [...allJids].map((jid) => {
    const meta = chatMetaByJid.get(jid);
    const newest = newestByJid.get(jid);
    const convSeconds = toUnixSeconds(meta?.conversationTimestamp);
    const lastSeconds = Math.max(convSeconds ?? 0, newest?.seconds ?? 0);
    const rawName = meta?.name?.trim();
    const title = rawName && !isPhoneLike(rawName) ? rawName : null;
    return {
      wa_account_id: waAccountId,
      jid,
      is_group: jid.endsWith("@g.us"),
      ...(title ? { title } : {}),
      unread_count: meta?.unreadCount ?? 0,
      ...(lastSeconds > 0
        ? { last_message_at: new Date(lastSeconds * 1000).toISOString() }
        : {}),
      ...(newest ? { last_message_preview: newest.preview } : {}),
      is_archived: Boolean(meta?.archived),
    };
  });

  const jidToChatId = new Map<string, string>();
  for (const batch of chunk(chatRows, UPSERT_CHUNK)) {
    const { data, error } = await supabase
      .from("wa_chats")
      .upsert(batch, { onConflict: "wa_account_id,jid" })
      .select("id, jid");
    if (error) throw new Error(error.message);
    for (const row of data ?? []) jidToChatId.set(row.jid as string, row.id as string);
  }

  // 4. Messages — attach chat_id (via normalized jid), batch upsert.
  const messageRows = parsed
    .map((m): Record<string, unknown> | null => {
      const chatId = jidToChatId.get(normalize(m.jid));
      if (!chatId) return null;
      return { chat_id: chatId, ...m.row };
    })
    .filter((r): r is Record<string, unknown> => r !== null);

  for (const batch of chunk(messageRows, UPSERT_CHUNK)) {
    const { error } = await supabase
      .from("wa_messages")
      .upsert(batch, { onConflict: "chat_id,wa_message_id" });
    if (error) throw new Error(error.message);
  }

  return { chats: chatRows.length, contacts: contactRows.length, messages: messageRows.length };
}
