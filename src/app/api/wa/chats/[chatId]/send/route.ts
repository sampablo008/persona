import { NextResponse } from "next/server";
import { z } from "zod";
import { handleError } from "@/lib/apiError";
import { WaWorkerError, isWaWorkerConfigured } from "@/lib/waWorker";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import * as waInboxService from "@/services/waInboxService";

export const runtime = "nodejs";

const SendSchema = z.object({
  text: z.string().trim().min(1).max(4096),
  reply_to_message_id: z.string().uuid().optional(),
});

type Params = { params: Promise<{ chatId: string }> };

export async function POST(request: Request, { params }: Params) {
  if (!isSupabaseConfigured() || !isWaWorkerConfigured()) {
    return NextResponse.json({ error: "Service not configured" }, { status: 503 });
  }
  try {
    const { chatId } = await params;
    const body: unknown = await request.json();
    const parsed = SendSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid request" }, { status: 400 });
    }
    const result = await waInboxService.sendChatMessage(chatId, parsed.data.text, {
      replyToMessageId: parsed.data.reply_to_message_id,
    });
    return NextResponse.json(result);
  } catch (err) {
    if (err instanceof WaWorkerError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    if (err instanceof Error && err.message === "Not authenticated") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    if (err instanceof Error && err.message === "Chat not found") {
      return NextResponse.json({ error: err.message }, { status: 404 });
    }
    return handleError(err);
  }
}
