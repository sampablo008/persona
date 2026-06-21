import { NextResponse } from "next/server";
import { handleError } from "@/lib/apiError";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import * as waInboxService from "@/services/waInboxService";

export const runtime = "nodejs";

type Params = { params: Promise<{ id: string }> };

export async function GET(request: Request, { params }: Params) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json({ error: "Supabase not configured" }, { status: 503 });
  }
  try {
    const { id } = await params;
    const { searchParams } = new URL(request.url);
    const search = searchParams.get("search") ?? undefined;
    const chats = await waInboxService.listChatsForAccount(id, search);
    return NextResponse.json(chats);
  } catch (err) {
    if (err instanceof Error && err.message === "Not authenticated") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    if (err instanceof Error && err.message === "Account not found") {
      return NextResponse.json({ error: err.message }, { status: 404 });
    }
    return handleError(err);
  }
}
