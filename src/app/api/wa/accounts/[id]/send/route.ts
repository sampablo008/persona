import { NextResponse } from "next/server";
import { z } from "zod";
import { handleError } from "@/lib/apiError";
import { WaWorkerError, isWaWorkerConfigured } from "@/lib/waWorker";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import * as waAccountService from "@/services/waAccountService";

export const runtime = "nodejs";

const SendSchema = z.object({
  jid: z.string().min(1),
  text: z.string().trim().min(1).max(4096),
});

type Params = { params: Promise<{ id: string }> };

export async function POST(request: Request, { params }: Params) {
  if (!isSupabaseConfigured() || !isWaWorkerConfigured()) {
    return NextResponse.json({ error: "Service not configured" }, { status: 503 });
  }
  try {
    const { id } = await params;
    const body: unknown = await request.json();
    const parsed = SendSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid request" }, { status: 400 });
    }
    const result = await waAccountService.sendWhatsAppMessage(
      id,
      parsed.data.jid,
      parsed.data.text,
    );
    return NextResponse.json(result);
  } catch (err) {
    if (err instanceof WaWorkerError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    if (err instanceof Error && err.message === "Not authenticated") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    return handleError(err);
  }
}
