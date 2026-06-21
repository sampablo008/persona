import "./bootstrapEnv.js";
import { loadWorkerEnv } from "./env.js";
import { createSupabaseAdmin } from "./supabase.js";
import { SessionManager } from "./sessionManager.js";
import { createHttpServer } from "./http.js";

async function main() {
  const env = loadWorkerEnv();
  const supabase = createSupabaseAdmin(env);
  const sessions = new SessionManager(supabase, env);

  await sessions.bootstrap();

  const server = createHttpServer(env, sessions);
  server.listen(env.WA_WORKER_PORT, () => {
    console.log(`[wa-worker] listening on http://localhost:${env.WA_WORKER_PORT}`);
    console.log(`[wa-worker] health: http://localhost:${env.WA_WORKER_PORT}/health`);
  });
}

main().catch((err) => {
  console.error("[wa-worker] fatal:", err);
  process.exit(1);
});
