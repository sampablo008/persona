import type { WaChat } from "@/schemas/wa";

export function isPhoneLike(value: string): boolean {
  const trimmed = value.trim();
  if (!trimmed) return false;
  const digits = trimmed.replace(/\D/g, "");
  return digits.length >= 8 && /^[\d\s+\-()]+$/.test(trimmed);
}

export function formatWaJidPhone(jid: string): string {
  const local = jid.split("@")[0] ?? jid;
  if (/^\d{8,}$/.test(local)) return `+${local}`;
  return local;
}

export function chatDisplayName(chat: WaChat): string {
  if (chat.is_group && chat.title?.trim()) return chat.title.trim();

  const saved = chat.contact_name?.trim();
  if (saved) return saved;

  const push = chat.contact_push_name?.trim();
  if (push) return push;

  const title = chat.title?.trim();
  if (title && !isPhoneLike(title)) return title;

  return formatWaJidPhone(chat.jid);
}

export function chatDisplaySubtitle(chat: WaChat): string | null {
  if (chat.is_group) return "Group chat";

  const push = chat.contact_push_name?.trim();
  const saved = chat.contact_name?.trim();
  if (saved && push && saved !== push) return push;

  const phone = formatWaJidPhone(chat.jid);
  const name = chatDisplayName(chat);
  if (name !== phone) return phone;

  return null;
}

export function chatAvatarUrl(chat: WaChat): string | null {
  const url = chat.contact_avatar_url?.trim();
  return url || null;
}

export function chatAvatarInitial(chat: WaChat): string {
  const name = chatDisplayName(chat);
  const letter = name.replace(/[^a-zA-Z0-9]/g, "").slice(0, 1);
  return (letter || name.slice(0, 1) || "?").toUpperCase();
}
