import { createAdminClient } from "@/lib/supabase/admin";
import { isSupabaseConfigured } from "@/lib/supabase/config";

export const runtime = "nodejs";

export async function GET() {
  if (!isSupabaseConfigured()) {
    return Response.json(
      { ok: false, configured: false, error: "Supabase env vars not set" },
      { status: 503 },
    );
  }

  if (!process.env.SUPABASE_SERVICE_ROLE_KEY?.trim()) {
    return Response.json(
      {
        ok: false,
        configured: true,
        error: "SUPABASE_SERVICE_ROLE_KEY required for health check",
      },
      { status: 503 },
    );
  }

  try {
    const supabase = createAdminClient();
    const { error } = await supabase.auth.admin.listUsers({ page: 1, perPage: 1 });
    if (error) {
      return Response.json(
        { ok: false, configured: true, error: error.message },
        { status: 503 },
      );
    }
    return Response.json({ ok: true, configured: true });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown error";
    return Response.json({ ok: false, configured: true, error: message }, { status: 503 });
  }
}
