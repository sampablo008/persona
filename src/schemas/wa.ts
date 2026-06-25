import { z } from "zod";

export const WaSessionStatusSchema = z.enum([
  "disconnected",
  "connecting",
  "qr_pending",
  "connected",
]);

export const WaMessageTypeSchema = z.enum([
  "text",
  "image",
  "audio",
  "video",
  "document",
  "sticker",
  "reaction",
  "other",
]);

export const WaMessageStatusSchema = z.enum([
  "pending",
  "sent",
  "delivered",
  "read",
  "failed",
]);

export type WaSessionStatus = z.infer<typeof WaSessionStatusSchema>;
export type WaMessageType = z.infer<typeof WaMessageTypeSchema>;
export type WaMessageStatus = z.infer<typeof WaMessageStatusSchema>;

export const WaAccountSchema = z.object({
  id: z.string().uuid(),
  user_id: z.string().uuid(),
  phone: z.string().nullable(),
  display_name: z.string().nullable(),
  default_persona_id: z.string().nullable(),
  session_status: WaSessionStatusSchema,
  last_seen_at: z.string().nullable(),
  created_at: z.string(),
  updated_at: z.string(),
});

export type WaAccount = z.infer<typeof WaAccountSchema>;

export const CreateWaAccountSchema = z.object({
  display_name: z.string().trim().min(1).max(120).optional(),
});

export const UpdateWaAccountSchema = z.object({
  display_name: z.string().trim().min(1).max(120).optional(),
  default_persona_id: z.string().nullable().optional(),
  session_status: WaSessionStatusSchema.optional(),
  phone: z.string().trim().max(32).optional(),
  last_seen_at: z.string().datetime().optional(),
});

export type UpdateWaAccountInput = z.infer<typeof UpdateWaAccountSchema>;

export const WaContactSchema = z.object({
  id: z.string().uuid(),
  wa_account_id: z.string().uuid(),
  jid: z.string().min(1),
  name: z.string().nullable(),
  push_name: z.string().nullable(),
  avatar_url: z.string().nullable(),
  created_at: z.string(),
  updated_at: z.string(),
});

export type WaContact = z.infer<typeof WaContactSchema>;

export const WaChatSchema = z.object({
  id: z.string().uuid(),
  wa_account_id: z.string().uuid(),
  jid: z.string().min(1),
  is_group: z.boolean(),
  title: z.string().nullable(),
  unread_count: z.number().int().nonnegative(),
  last_message_at: z.string().nullable(),
  last_message_preview: z.string().nullable(),
  persona_id: z.string().nullable(),
  ai_enabled: z.boolean(),
  is_archived: z.boolean(),
  created_at: z.string(),
  updated_at: z.string(),
  /** Enriched from wa_contacts (not stored on wa_chats). */
  contact_name: z.string().nullable().optional(),
  contact_push_name: z.string().nullable().optional(),
  contact_avatar_url: z.string().nullable().optional(),
});

export type WaChat = z.infer<typeof WaChatSchema>;

export const UpdateWaChatSchema = z.object({
  title: z.string().trim().max(256).optional(),
  unread_count: z.number().int().nonnegative().optional(),
  last_message_at: z.string().datetime().optional(),
  last_message_preview: z.string().max(500).optional(),
  persona_id: z.string().nullable().optional(),
  ai_enabled: z.boolean().optional(),
  is_archived: z.boolean().optional(),
});

export type UpdateWaChatInput = z.infer<typeof UpdateWaChatSchema>;

export const WaMessageSchema = z.object({
  id: z.string().uuid(),
  chat_id: z.string().uuid(),
  wa_message_id: z.string().min(1),
  from_me: z.boolean(),
  body: z.string().nullable(),
  media_url: z.string().url().nullable(),
  media_mime: z.string().nullable(),
  message_type: WaMessageTypeSchema,
  quoted_wa_message_id: z.string().nullable(),
  timestamp: z.string(),
  status: WaMessageStatusSchema,
  transcript: z.string().nullable(),
  /** English of the display text (body ?? transcript). Null = not translated. */
  translation_en: z.string().nullable(),
  /** Detected source language ('en' = source already English, no LLM ran). */
  translated_lang: z.string().nullable(),
  translated_at: z.string().nullable(),
  created_at: z.string(),
});

export type WaMessage = z.infer<typeof WaMessageSchema>;

export const AiSuggestionSchema = z.object({
  id: z.string().uuid(),
  chat_id: z.string().uuid(),
  latest_message_id: z.string().uuid().nullable(),
  context_summary: z.string().nullable(),
  reply: z.string(),
  model: z.string().nullable(),
  persona_id: z.string().nullable(),
  persona_name: z.string().nullable(),
  created_at: z.string(),
});

export type AiSuggestion = z.infer<typeof AiSuggestionSchema>;

export const AiSettingsSchema = z.object({
  user_id: z.string().uuid(),
  default_persona_id: z.string().nullable(),
  model: z.string().nullable(),
  temperature: z.number().nullable(),
  language: z.string().nullable(),
  tone: z.string().nullable(),
  redact_pii: z.boolean(),
  daily_suggestion_cap: z.number().int().positive(),
  created_at: z.string(),
  updated_at: z.string(),
});

export type AiSettings = z.infer<typeof AiSettingsSchema>;

export const UpdateAiSettingsSchema = z.object({
  default_persona_id: z.string().nullable().optional(),
  model: z.string().trim().max(120).optional(),
  temperature: z.number().min(0).max(2).optional(),
  language: z.string().trim().max(16).optional(),
  tone: z.string().trim().max(64).optional(),
  redact_pii: z.boolean().optional(),
  daily_suggestion_cap: z.number().int().min(10).max(2000).optional(),
});

export type UpdateAiSettingsInput = z.infer<typeof UpdateAiSettingsSchema>;
