import { NextResponse } from "next/server";
import { z } from "zod";
import { handleError } from "@/lib/apiError";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import * as waInboxService from "@/services/waInboxService";

export const runtime = "nodejs";
export const maxDuration = 60;

type Params = { params: Promise<{ chatId: string }> };

const BodySchema = z.object({
  messageIds: z.array(z.string().min(1)).min(1).max(100),
});

export async function POST(request: Request, { params }: Params) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json({ error: "Supabase not configured" }, { status: 503 });
  }
  try {
    const { chatId } = await params;
    const { messageIds } = BodySchema.parse(await request.json());
    const translations = await waInboxService.translateChatMessages(chatId, messageIds);
    return NextResponse.json({ translations });
  } catch (err) {
    if (err instanceof Error && err.message === "Not authenticated") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    if (err instanceof Error && err.message === "Chat not found") {
      return NextResponse.json({ error: err.message }, { status: 404 });
    }
    return handleError(err);
  }
}
