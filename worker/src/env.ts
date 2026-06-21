import { z } from "zod";

function optionalNonEmptyString() {
  return z
    .string()
    .optional()
    .transform((value) => (value?.trim() ? value.trim() : undefined));
}

const hexKey64 = z
  .preprocess(
    (value) => (typeof value === "string" && value.trim() ? value.trim() : undefined),
    z
      .string()
      .regex(/^[0-9a-fA-F]{64}$/, "WA_SESSION_ENCRYPTION_KEY must be 64 hex characters (32 bytes)")
      .optional(),
  );

export const WorkerEnvSchema = z.object({
  WA_WORKER_PORT: z.coerce.number().int().positive().default(4001),
  WA_WORKER_SECRET: optionalNonEmptyString(),
  SUPABASE_URL: z.string().url(),
  SUPABASE_SERVICE_ROLE_KEY: z.string().min(1),
  WA_SESSION_ENCRYPTION_KEY: hexKey64,
  OPENAI_API_KEY: optionalNonEmptyString(),
  GOOGLE_GENERATIVE_AI_API_KEY: optionalNonEmptyString(),
  LOG_LEVEL: z.enum(["fatal", "error", "warn", "info", "debug", "trace", "silent"]).optional(),
});

export type WorkerEnv = z.infer<typeof WorkerEnvSchema>;

function workerProcessEnv(): NodeJS.ProcessEnv {
  const env = { ...process.env };
  if (!env.SUPABASE_URL?.trim() && env.NEXT_PUBLIC_SUPABASE_URL?.trim()) {
    env.SUPABASE_URL = env.NEXT_PUBLIC_SUPABASE_URL.trim();
  }
  return env;
}

export function loadWorkerEnv(): WorkerEnv {
  const parsed = WorkerEnvSchema.safeParse(workerProcessEnv());
  if (!parsed.success) {
    const message = parsed.error.issues
      .map((issue) => `${issue.path.join(".")}: ${issue.message}`)
      .join("\n");
    throw new Error(`Invalid worker environment:\n${message}`);
  }
  return parsed.data;
}
