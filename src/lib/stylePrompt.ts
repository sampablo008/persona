import {
  EMOJI_OPTIONS,
  FORMALITY_OPTIONS,
  LANGUAGE_FLAVOR_OPTIONS,
  MESSAGE_LENGTH_OPTIONS,
  PACING_OPTIONS,
  SLANG_OPTIONS,
  TONE_OPTIONS,
  findStyleOptionLabel,
} from "@/lib/styleOptions";
import type { CommunicationStyle } from "@/schemas/style";

const SLANG_GUIDANCE: Record<CommunicationStyle["slangLevel"], string> = {
  none: "Use standard English only. No slang, abbreviations, or internet shorthand.",
  light: "Light informal touch is OK (e.g. honestly, kinda, a bit) — do not overdo it.",
  moderate:
    "Use natural social/informal phrasing regularly. Sound like a real texting conversation.",
  heavy:
    "Lean into slang and internet-native language where it fits. Stay understandable.",
};

const EMOJI_GUIDANCE: Record<CommunicationStyle["emojiUse"], string> = {
  never: "Do not use emojis.",
  rare: "Emojis sparingly — at most one every few messages, only when it adds warmth.",
  sometimes: "Use emojis naturally when they fit the mood; not every message.",
  frequent: "Emojis are part of your normal texting style — use them authentically, not excessively.",
};

const LENGTH_GUIDANCE: Record<CommunicationStyle["messageLength"], string> = {
  short:
    "Keep replies very short: prefer a single line or 1–2 short sentences. No paragraphs unless they explicitly ask for more.",
  brief: "Keep replies short: usually 1–3 sentences, text-message length unless they ask for detail.",
  medium: "Default to concise paragraphs; expand only when the topic needs it.",
  detailed:
    "You may give longer, structured answers when explaining — still stay conversational.",
};

const PACING_GUIDANCE: Record<CommunicationStyle["pacing"], string> = {
  slow_thoughtful:
    "Measured, thoughtful rhythm — do not rush. One idea at a time.",
  natural: "Normal back-and-forth chat rhythm.",
  quick_bouncy:
    "Energetic, quick replies — short bursts, enthusiastic momentum.",
};

const FLAVOR_GUIDANCE: Record<CommunicationStyle["languageFlavor"], string> = {
  standard: "Clear, natural global English.",
  millennial: "Relatable millennial internet tone — warm, slightly informal, not try-hard.",
  gen_z: "Contemporary gen-z texting voice — current phrasing, not corporate.",
  custom: "Follow the custom slang and dialect notes below.",
};

export function composeStylePromptBlock(style: CommunicationStyle): string {
  const tone = findStyleOptionLabel(TONE_OPTIONS, style.tone);
  const formality = findStyleOptionLabel(FORMALITY_OPTIONS, style.formality);

  const lines = [
    "## Communication & texting style",
    "Match this voice in every reply. This overrides generic assistant tone.",
    "",
    `- **Tone:** ${tone}`,
    `- **Formality:** ${formality}`,
    `- **Slang:** ${SLANG_GUIDANCE[style.slangLevel]}`,
    `- **Emojis:** ${EMOJI_GUIDANCE[style.emojiUse]}`,
    `- **Reply length:** ${LENGTH_GUIDANCE[style.messageLength]}`,
    `- **Pacing:** ${PACING_GUIDANCE[style.pacing]}`,
    `- **Language flavor:** ${FLAVOR_GUIDANCE[style.languageFlavor]}`,
  ];

  if (style.textingHabits?.trim()) {
    lines.push(
      "",
      "**Texting habits & word rules (follow strictly):**",
      style.textingHabits.trim(),
    );
  }

  if (style.languageFlavor === "custom" || style.slangNotes?.trim()) {
    lines.push(
      "",
      "**Slang & dialect notes:**",
      style.slangNotes?.trim() || "(none specified — infer from persona)",
    );
  }

  if (style.preferredPhrases?.trim()) {
    lines.push("", "**Phrases to use when natural:**", style.preferredPhrases.trim());
  }

  if (style.avoidPhrases?.trim()) {
    lines.push("", "**Never use or avoid:**", style.avoidPhrases.trim());
  }

  lines.push(
    "",
    "Write like a human texting in this style — not like a help article or email newsletter.",
  );

  return lines.join("\n");
}
