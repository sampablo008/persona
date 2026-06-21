import { nanoid } from "nanoid";
import { PERSONA_CHUNK_MAX_CHARS } from "@/lib/personaConstants";
import type { PersonaChunk } from "@/schemas/persona";

function splitOversized(text: string, max: number): string[] {
  const parts: string[] = [];
  for (let i = 0; i < text.length; i += max) {
    parts.push(text.slice(i, i + max));
  }
  return parts;
}

export function chunkPersonaRaw(personaRaw: string): PersonaChunk[] {
  const trimmed = personaRaw.trim();
  if (!trimmed) return [];

  const sections = trimmed.split(/(?=^##\s)/m).filter(Boolean);
  const chunks: PersonaChunk[] = [];

  for (const section of sections) {
    const lines = section.trim().split("\n");
    const headingLine = lines[0] ?? "";
    const heading = headingLine.replace(/^#+\s*/, "").trim() || "Overview";
    const body = lines.slice(1).join("\n").trim() || section.trim();
    const text = body.length > 0 ? body : section.trim();

    for (const part of splitOversized(text, PERSONA_CHUNK_MAX_CHARS)) {
      chunks.push({
        id: nanoid(8),
        heading,
        text: part.trim(),
      });
    }
  }

  if (!chunks.length) {
    for (const part of splitOversized(trimmed, PERSONA_CHUNK_MAX_CHARS)) {
      chunks.push({ id: nanoid(8), heading: "Overview", text: part });
    }
  }

  return chunks;
}
