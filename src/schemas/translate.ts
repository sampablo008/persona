import { z } from "zod";

export const TranslateRequestSchema = z.object({
  text: z.string().min(1).max(8000),
  /** When set and non-English, always translate `text` to English for operator review. */
  referenceText: z.string().max(8000).optional(),
  /** Resolve the persona model from this WhatsApp chat (preferred in inbox). */
  chatId: z.string().min(1).optional(),
  /** Resolve the persona model directly (e.g. admin preview). */
  personaId: z.string().min(1).optional(),
});

export const TranslateResponseSchema = z.object({
  isEnglish: z.boolean(),
  translated: z.string().optional(),
});

export type TranslateResponse = z.infer<typeof TranslateResponseSchema>;
