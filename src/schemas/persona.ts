import { z } from "zod";

export const PersonaChunkSchema = z.object({
  id: z.string().min(1),
  heading: z.string(),
  text: z.string().min(1),
});

export type PersonaChunk = z.infer<typeof PersonaChunkSchema>;

export const PersonaChunkListSchema = z.array(PersonaChunkSchema);
