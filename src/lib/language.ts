import { franc } from "franc-min";

const MIN_FRANC_LENGTH = 12;

const NON_LATIN_LETTER_RE = /[^\p{Script=Latin}\s\d\p{P}\p{S}\p{M}\p{Z}\p{C}]/u;
const LATIN_DIACRITIC_RE = /\p{Mn}|[À-ÖØ-öø-ÿĀ-žƀ-ɏ]/u;

const ENGLISH_HINT_WORDS = new Set([
  "a", "an", "the", "and", "or", "but", "if", "then", "so", "because", "as",
  "is", "am", "are", "was", "were", "be", "been", "being",
  "have", "has", "had", "having",
  "do", "does", "did", "doing",
  "will", "would", "should", "could", "can", "cant", "cannot", "wont", "dont", "didnt", "doesnt", "isnt", "wasnt", "werent", "havent", "hasnt", "hadnt",
  "i", "im", "ive", "id", "ill",
  "you", "youre", "youve", "youd", "youll", "your", "yours",
  "he", "hes", "she", "shes", "it", "its", "we", "were", "weve", "well", "they", "theyre", "theyve",
  "me", "him", "her", "us", "them", "my", "his", "our", "their",
  "this", "that", "these", "those",
  "with", "from", "to", "in", "on", "at", "by", "for", "of", "about", "into", "over", "under", "out", "up", "down", "off",
  "when", "where", "why", "how", "what", "who", "whom", "which",
  "good", "bad", "great", "nice", "fine", "okay", "ok", "yes", "no", "not", "yeah", "yep", "nope",
  "hi", "hello", "hey", "bye", "thanks", "thank", "please", "sorry", "lol", "lmao", "haha", "hehe",
  "really", "very", "much", "many", "more", "less", "few", "some", "any", "all", "every", "each",
  "now", "today", "tomorrow", "yesterday", "later", "soon", "always", "never", "sometimes", "again", "still", "just",
  "love", "like", "want", "need", "know", "think", "see", "go", "come", "make", "take", "say", "tell", "get", "got",
]);

function stripNonLetters(text: string): string {
  return text.replace(/[^\p{L}\p{M}\s]/gu, " ").replace(/\s+/g, " ").trim();
}

function normalizeWord(word: string): string {
  return word.toLowerCase().replace(/[^a-z]/g, "");
}

const FRANC_LANGUAGE_LABELS: Record<string, string> = {
  eng: "English",
  spa: "Spanish",
  pol: "Polish",
  fra: "French",
  deu: "German",
  ita: "Italian",
  por: "Portuguese",
  rus: "Russian",
  ukr: "Ukrainian",
  ara: "Arabic",
  hin: "Hindi",
  zho: "Chinese",
  jpn: "Japanese",
  kor: "Korean",
  tur: "Turkish",
  vie: "Vietnamese",
  tha: "Thai",
  ind: "Indonesian",
  nld: "Dutch",
  swe: "Swedish",
  nor: "Norwegian",
  dan: "Danish",
  fin: "Finnish",
  ces: "Czech",
  ron: "Romanian",
  hun: "Hungarian",
  ell: "Greek",
  heb: "Hebrew",
};

/** Human-readable language hint for LLM prompts (null when inbound looks English). */
export function languageHintForPrompt(text: string): string | null {
  if (isLikelyEnglish(text)) return null;

  const lettersOnly = stripNonLetters(text);
  if (lettersOnly.length < MIN_FRANC_LENGTH) {
    return "the same language as their latest message (not English)";
  }

  const detected = franc(lettersOnly, { minLength: 3 });
  if (detected === "eng" || detected === "und") {
    return "the same language as their latest message (not English)";
  }

  const label = FRANC_LANGUAGE_LABELS[detected];
  return label ?? "the same language as their latest message (not English)";
}

export function buildReplyLanguageRules(latestInboundText: string): string {
  const hint = languageHintForPrompt(latestInboundText);
  if (!hint) {
    return `- Write the reply in English (matching their latest message language).
- context_summary must be in English for the operator.`;
  }

  return `- Their latest message is not in English. Write the reply entirely in ${hint}.
- Do not switch to English in the reply unless they wrote in English.
- Persona style notes about "English" apply to voice and tone only — still write the reply in ${hint}.
- context_summary must be in English for the operator (brief situation summary).`;
}

export function isLikelyEnglish(text: string): boolean {
  const trimmed = text.trim();
  if (!trimmed) return true;

  const lettersOnly = stripNonLetters(trimmed);
  if (!lettersOnly) return true;

  if (NON_LATIN_LETTER_RE.test(lettersOnly)) return false;
  if (LATIN_DIACRITIC_RE.test(lettersOnly)) return false;

  const words = lettersOnly.split(/\s+/).map(normalizeWord).filter(Boolean);
  if (words.length === 0) return true;

  const hits = words.reduce((n, w) => (ENGLISH_HINT_WORDS.has(w) ? n + 1 : n), 0);
  if (hits > 0) return true;

  if (lettersOnly.length < MIN_FRANC_LENGTH) return true;

  const detected = franc(lettersOnly, { minLength: 3 });
  return detected === "eng" || detected === "und";
}
