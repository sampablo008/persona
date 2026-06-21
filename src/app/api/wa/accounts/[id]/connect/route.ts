import { NextResponse } from "next/server";
import { handleError } from "@/lib/apiError";
import { WaWorkerError } from "@/lib/waWorker";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { isWaWorkerConfigured } from "@/lib/waWorker";
import * as waAccountService from "@/services/waAccountService";

export const runtime = "nodejs";

type Params = { params: Promise<{ id: string }> };

export async function POST(_request: Request, { params }: Params) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json({ error: "Supabase not configured" }, { status: 503 });
  }
  if (!isWaWorkerConfigured()) {
    return NextResponse.json({ error: "WhatsApp worker not configured" }, { status: 503 });
  }
  try {
    const { id } = await params;
    const result = await waAccountService.connectAccount(id);
    return NextResponse.json(result);
  } catch (err) {
    if (err instanceof WaWorkerError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    if (err instanceof Error && err.message === "Not authenticated") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    if (err instanceof Error && err.message === "Account not found") {
      return NextResponse.json({ error: err.message }, { status: 404 });
    }
    return handleError(err);
  }
}
