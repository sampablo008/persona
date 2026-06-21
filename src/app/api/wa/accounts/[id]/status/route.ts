import { NextResponse } from "next/server";
import { handleError } from "@/lib/apiError";
import { WaWorkerError, isWaWorkerConfigured } from "@/lib/waWorker";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import * as waAccountService from "@/services/waAccountService";

export const runtime = "nodejs";

type Params = { params: Promise<{ id: string }> };

export async function GET(_request: Request, { params }: Params) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json({ error: "Supabase not configured" }, { status: 503 });
  }
  try {
    const { id } = await params;
    const account = await waAccountService.getMyAccount(id);
    if (!account) {
      return NextResponse.json({ error: "Not found" }, { status: 404 });
    }

    let workerStatus: string | null = null;
    if (isWaWorkerConfigured()) {
      try {
        const live = await waAccountService.getAccountStatus(id);
        workerStatus = live.status;
      } catch (err) {
        if (!(err instanceof WaWorkerError)) throw err;
      }
    }

    return NextResponse.json({
      dbStatus: account.session_status,
      workerStatus,
      phone: account.phone,
    });
  } catch (err) {
    if (err instanceof Error && err.message === "Not authenticated") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    return handleError(err);
  }
}
