import { RAG_CHUNKS_PER_MESSAGE } from "@/lib/personaConstants";
import type { PersonaChunk } from "@/schemas/persona";

const STOP_WORDS = new Set([
  "a",
  "an",
  "the",
  "is",
  "are",
  "was",
  "were",
  "be",
  "been",
  "being",
  "have",
  "has",
  "had",
  "do",
  "does",
  "did",
  "will",
  "would",
  "could",
  "should",
  "may",
  "might",
  "must",
  "shall",
  "can",
  "to",
  "of",
  "in",
  "for",
  "on",
  "with",
  "at",
  "by",
  "from",
  "as",
  "into",
  "through",
  "about",
  "i",
  "you",
  "he",
  "she",
  "it",
  "we",
  "they",
  "what",
  "which",
  "who",
  "whom",
  "this",
  "that",
  "these",
  "those",
  "am",
  "and",
  "but",
  "if",
  "or",
  "because",
  "so",
  "than",
  "too",
  "very",
  "just",
  "not",
  "no",
  "yes",
  "how",
  "when",
  "where",
  "why",
  "me",
  "my",
  "your",
  "our",
]);

function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .split(/\s+/)
    .filter((w) => w.length > 2 && !STOP_WORDS.has(w));
}

function scoreChunk(chunk: PersonaChunk, queryTokens: string[]): number {
  if (!queryTokens.length) return 0;
  const hay = `${chunk.heading} ${chunk.text}`.toLowerCase();
  let score = 0;
  for (const token of queryTokens) {
    if (hay.includes(token)) score += 1;
    if (chunk.heading.toLowerCase().includes(token)) score += 2;
  }
  return score;
}

export function retrievePersonaChunks(
  chunks: PersonaChunk[],
  query: string,
  limit = RAG_CHUNKS_PER_MESSAGE,
): PersonaChunk[] {
  if (!chunks.length) return [];

  const queryTokens = tokenize(query);
  if (!queryTokens.length) {
    return [];
  }

  return [...chunks]
    .map((chunk) => ({ chunk, score: scoreChunk(chunk, queryTokens) }))
    .sort((a, b) => b.score - a.score)
    .filter((row) => row.score > 0)
    .slice(0, limit)
    .map((row) => row.chunk);
}
