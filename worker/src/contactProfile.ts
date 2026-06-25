import type { WASocket } from "@whiskeysockets/baileys";
import type { SupabaseClient } from "@supabase/supabase-js";
import pino from "pino";
import type { WorkerDatabase } from "./supabase.js";

const logger = pino({ level: process.env.LOG_LEVEL ?? "info" });
const BUCKET = "wa-media";

function avatarStoragePath(accountId: string, jid: string): string {
  // Sanitize to an alphanumeric key — NEVER encodeURIComponent here: percent
  // chars become literal bytes in the storage key, then getPublicUrl re-encodes
  // them (%40 -> %2540) and the object 404s. Keep the key URL-safe instead.
  const safe = jid.replace(/[^a-zA-Z0-9]/g, "_");
  return `avatars/${accountId}/${safe}.jpg`;
}

function displayNameFromContact(contact: {
  name?: string | null;
  push_name?: string | null;
}): string | null {
  const saved = contact.name?.trim();
  if (saved) return saved;
  const push = contact.push_name?.trim();
  if (push) return push;
  return null;
}

function isPhoneLike(value: string): boolean {
  const trimmed = value.trim();
  if (!trimmed) return false;
  const digits = trimmed.replace(/\D/g, "");
  return digits.length >= 8 && /^[\d\s+\-()]+$/.test(trimmed);
}

export async function syncContactProfile(
  socket: WASocket,
  supabase: SupabaseClient<WorkerDatabase>,
  accountId: string,
  jid: string,
): Promise<void> {
  if (!jid || jid.endsWith("@g.us") || jid.endsWith("@broadcast")) return;

  const { data: existing } = await supabase
    .from("wa_contacts")
    .select("name, push_name, avatar_url")
    .eq("wa_account_id", accountId)
    .eq("jid", jid)
    .maybeSingle();

  // A correctly-built public URL for a sanitized key contains no '%'. If it
  // does, it's an old broken-scheme URL — discard and re-fetch.
  const existingAvatar = existing?.avatar_url ?? null;
  let avatarUrl = existingAvatar && !existingAvatar.includes("%") ? existingAvatar : null;

  if (!avatarUrl) {
    try {
      const ppUrl = await socket.profilePictureUrl(jid, "preview", 12_000);
      if (ppUrl) {
        const res = await fetch(ppUrl);
        if (res.ok) {
          const buffer = Buffer.from(await res.arrayBuffer());
          const path = avatarStoragePath(accountId, jid);
          const { error: uploadError } = await supabase.storage
            .from(BUCKET)
            .upload(path, buffer, {
              upsert: true,
              contentType: res.headers.get("content-type") ?? "image/jpeg",
            });

          if (!uploadError) {
            const { data: publicData } = supabase.storage.from(BUCKET).getPublicUrl(path);
            avatarUrl = publicData.publicUrl;
          }
        }
      }
    } catch (err) {
      logger.debug({ err, jid, accountId }, "Profile picture unavailable");
    }
  }

  const displayName = displayNameFromContact({
    name: existing?.name,
    push_name: existing?.push_name,
  });

  if (displayName) {
    const { data: chat } = await supabase
      .from("wa_chats")
      .select("title")
      .eq("wa_account_id", accountId)
      .eq("jid", jid)
      .maybeSingle();

    const currentTitle = chat?.title?.trim();
    if (!currentTitle || isPhoneLike(currentTitle)) {
      await supabase
        .from("wa_chats")
        .update({ title: displayName })
        .eq("wa_account_id", accountId)
        .eq("jid", jid);
    }
  }

  if (avatarUrl && avatarUrl !== existingAvatar) {
    await supabase
      .from("wa_contacts")
      .update({ avatar_url: avatarUrl })
      .eq("wa_account_id", accountId)
      .eq("jid", jid);
  } else if (!avatarUrl && existingAvatar?.includes("%")) {
    // Old broken URL and re-fetch failed — clear it so UI shows the initial
    // fallback instead of a broken image.
    await supabase
      .from("wa_contacts")
      .update({ avatar_url: null })
      .eq("wa_account_id", accountId)
      .eq("jid", jid);
  }
}
