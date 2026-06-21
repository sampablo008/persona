import { NextResponse } from "next/server";
import { handleError } from "@/lib/apiError";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import * as waInboxService from "@/services/waInboxService";

export const runtime = "nodejs";

type Params = { params: Promise<{ chatId: string }> };

export async function GET(request: Request, { params }: Params) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json({ error: "Supabase not configured" }, { status: 503 });
  }
  try {
    const { chatId } = await params;
    const { searchParams } = new URL(request.url);
    const before = searchParams.get("before") ?? undefined;
    const limit = Number(searchParams.get("limit") ?? "50");

    const messages = await waInboxService.listMessagesForChat(chatId, {
      before,
      limit: Number.isFinite(limit) ? limit : 50,
    });
    return NextResponse.json(messages);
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
