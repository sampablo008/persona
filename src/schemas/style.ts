import { z } from "zod";

export const ToneEnum = z.enum([
  "professional",
  "warm",
  "playful",
  "direct",
  "supportive",
]);
export type Tone = z.infer<typeof ToneEnum>;

export const FormalityEnum = z.enum([
  "formal",
  "neutral",
  "casual",
  "very_casual",
]);
export type Formality = z.infer<typeof FormalityEnum>;

export const SlangLevelEnum = z.enum(["none", "light", "moderate", "heavy"]);
export type SlangLevel = z.infer<typeof SlangLevelEnum>;

export const EmojiUseEnum = z.enum(["never", "rare", "sometimes", "frequent"]);
export type EmojiUse = z.infer<typeof EmojiUseEnum>;

export const MessageLengthEnum = z.enum([
  "short",
  "brief",
  "medium",
  "detailed",
]);
export type MessageLength = z.infer<typeof MessageLengthEnum>;

export const PacingEnum = z.enum([
  "slow_thoughtful",
  "natural",
  "quick_bouncy",
]);
export type Pacing = z.infer<typeof PacingEnum>;

export const LanguageFlavorEnum = z.enum([
  "standard",
  "gen_z",
  "millennial",
  "custom",
]);
export type LanguageFlavor = z.infer<typeof LanguageFlavorEnum>;

export const CommunicationStyleSchema = z.object({
  tone: ToneEnum.default("warm"),
  formality: FormalityEnum.default("casual"),
  slangLevel: SlangLevelEnum.default("light"),
  emojiUse: EmojiUseEnum.default("sometimes"),
  messageLength: MessageLengthEnum.default("medium"),
  pacing: PacingEnum.default("natural"),
  languageFlavor: LanguageFlavorEnum.default("standard"),
  /**
   * Free-form texting habits and word rules (e.g. don't say X — say Y,
   * punctuation quirks, message shape).
   */
  textingHabits: z.string().max(1000).optional(),
  /** Custom slang, abbreviations, or dialect notes (e.g. "ngl", "lowkey", Polish-English mix). */
  slangNotes: z.string().max(500).optional(),
  /** Phrases the assistant should use when natural. */
  preferredPhrases: z.string().max(500).optional(),
  /** Words or styles to avoid. */
  avoidPhrases: z.string().max(500).optional(),
});

export type CommunicationStyle = z.infer<typeof CommunicationStyleSchema>;

export const DEFAULT_COMMUNICATION_STYLE: CommunicationStyle =
  CommunicationStyleSchema.parse({});
