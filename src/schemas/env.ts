import { z } from "zod";

function optionalNonEmptyString() {
  return z
    .string()
    .optional()
    .transform((value) => (value?.trim() ? value.trim() : undefined));
}

export const EnvSchema = z.object({
  UPSTASH_REDIS_REST_URL: z.string().url(),
  UPSTASH_REDIS_REST_TOKEN: z.string().min(1),
  OPENROUTER_API_KEY: optionalNonEmptyString(),
  NEXT_PUBLIC_APP_URL: z.string().url().default("http://localhost:3000"),
  // Supabase (optional until WhatsApp features are enabled)
  NEXT_PUBLIC_SUPABASE_URL: optionalNonEmptyString(),
  NEXT_PUBLIC_SUPABASE_ANON_KEY: optionalNonEmptyString(),
  SUPABASE_SERVICE_ROLE_KEY: optionalNonEmptyString(),
  // WhatsApp worker (Phase 3+)
  WA_WORKER_URL: optionalNonEmptyString(),
  WA_WORKER_SECRET: optionalNonEmptyString(),
  WA_SESSION_ENCRYPTION_KEY: optionalNonEmptyString(),
});

export type Env = z.infer<typeof EnvSchema>;
