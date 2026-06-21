import type {
  CommunicationStyle,
  EmojiUse,
  Formality,
  LanguageFlavor,
  MessageLength,
  Pacing,
  SlangLevel,
  Tone,
} from "@/schemas/style";

type SelectOption<T extends string> = {
  value: T;
  label: string;
  description: string;
};

export const TONE_OPTIONS: SelectOption<Tone>[] = [
  {
    value: "warm",
    label: "Warm",
    description: "Friendly, approachable, emotionally present",
  },
  {
    value: "supportive",
    label: "Supportive",
    description: "Encouraging, validating, patient",
  },
  {
    value: "professional",
    label: "Professional",
    description: "Polished, competent, business-appropriate",
  },
  {
    value: "direct",
    label: "Direct",
    description: "Clear, efficient, no fluff",
  },
  {
    value: "playful",
    label: "Playful",
    description: "Light humor, teasing, fun energy",
  },
];

export const FORMALITY_OPTIONS: SelectOption<Formality>[] = [
  {
    value: "formal",
    label: "Formal",
    description: "Complete sentences, proper grammar, no contractions",
  },
  {
    value: "neutral",
    label: "Neutral",
    description: "Balanced — professional but approachable",
  },
  {
    value: "casual",
    label: "Casual",
    description: "Relaxed chat tone, contractions OK",
  },
  {
    value: "very_casual",
    label: "Very casual",
    description: "Text-message feel, informal phrasing",
  },
];

export const SLANG_OPTIONS: SelectOption<SlangLevel>[] = [
  {
    value: "none",
    label: "None",
    description: "Standard English only, no slang",
  },
  {
    value: "light",
    label: "Light",
    description: "Occasional informal words (e.g. kinda, honestly)",
  },
  {
    value: "moderate",
    label: "Moderate",
    description: "Regular informal/social phrasing",
  },
  {
    value: "heavy",
    label: "Heavy",
    description: "Strong slang and internet-native language",
  },
];

export const EMOJI_OPTIONS: SelectOption<EmojiUse>[] = [
  {
    value: "never",
    label: "Never",
    description: "No emojis in replies",
  },
  {
    value: "rare",
    label: "Rare",
    description: "At most one emoji per few messages",
  },
  {
    value: "sometimes",
    label: "Sometimes",
    description: "Natural emoji use when it fits the mood",
  },
  {
    value: "frequent",
    label: "Frequent",
    description: "Emojis are part of the usual texting style",
  },
];

export const MESSAGE_LENGTH_OPTIONS: SelectOption<MessageLength>[] = [
  {
    value: "short",
    label: "Short",
    description: "One line when possible; 1–2 short sentences max",
  },
  {
    value: "brief",
    label: "Brief",
    description: "1–3 short sentences; text-message length",
  },
  {
    value: "medium",
    label: "Medium",
    description: "A short paragraph when needed",
  },
  {
    value: "detailed",
    label: "Detailed",
    description: "Longer explanations when the topic needs it",
  },
];

export const PACING_OPTIONS: SelectOption<Pacing>[] = [
  {
    value: "slow_thoughtful",
    label: "Slow & thoughtful",
    description: "Measured replies, pauses, depth over speed",
  },
  {
    value: "natural",
    label: "Natural",
    description: "Normal conversational rhythm",
  },
  {
    value: "quick_bouncy",
    label: "Quick & bouncy",
    description: "Energetic, short bursts, rapid back-and-forth feel",
  },
];

export const LANGUAGE_FLAVOR_OPTIONS: SelectOption<LanguageFlavor>[] = [
  {
    value: "standard",
    label: "Standard",
    description: "Clear global English",
  },
  {
    value: "millennial",
    label: "Millennial",
    description: "Relatable, slightly nostalgic internet tone",
  },
  {
    value: "gen_z",
    label: "Gen Z",
    description: "Contemporary internet-native phrasing",
  },
  {
    value: "custom",
    label: "Custom",
    description: "Use slang notes field for dialect or mix",
  },
];

export const STYLE_FIELD_GROUPS = [
  { key: "tone" as const, label: "Tone", options: TONE_OPTIONS },
  { key: "formality" as const, label: "Formality", options: FORMALITY_OPTIONS },
  { key: "slangLevel" as const, label: "Slang", options: SLANG_OPTIONS },
  { key: "emojiUse" as const, label: "Emojis", options: EMOJI_OPTIONS },
  {
    key: "messageLength" as const,
    label: "Reply length",
    options: MESSAGE_LENGTH_OPTIONS,
  },
  { key: "pacing" as const, label: "Pacing", options: PACING_OPTIONS },
  {
    key: "languageFlavor" as const,
    label: "Language flavor",
    options: LANGUAGE_FLAVOR_OPTIONS,
  },
] as const;

export function findStyleOptionLabel<T extends string>(
  options: SelectOption<T>[],
  value: T,
): string {
  return options.find((o) => o.value === value)?.label ?? value;
}

export function previewCommunicationStyle(style: CommunicationStyle): string {
  const lines = STYLE_FIELD_GROUPS.map(
    (g) =>
      `${g.label}: ${findStyleOptionLabel(g.options, style[g.key])}`,
  );
  if (style.textingHabits?.trim()) {
    lines.push(`Texting habits: ${style.textingHabits.trim()}`);
  }
  if (style.slangNotes?.trim()) lines.push(`Slang notes: ${style.slangNotes.trim()}`);
  if (style.preferredPhrases?.trim()) {
    lines.push(`Use phrases: ${style.preferredPhrases.trim()}`);
  }
  if (style.avoidPhrases?.trim()) {
    lines.push(`Avoid: ${style.avoidPhrases.trim()}`);
  }
  return lines.join("\n");
}
