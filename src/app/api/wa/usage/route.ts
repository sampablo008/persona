import { NextResponse } from "next/server";
import { handleError } from "@/lib/apiError";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import * as waUsageService from "@/services/waUsageService";

export const runtime = "nodejs";

export async function GET() {
  if (!isSupabaseConfigured()) {
    return NextResponse.json({ error: "Supabase not configured" }, { status: 503 });
  }
  try {
    const usage = await waUsageService.getMyWaUsage();
    return NextResponse.json(usage);
  } catch (err) {
    if (err instanceof Error && err.message === "Not authenticated") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    return handleError(err);
  }
}
