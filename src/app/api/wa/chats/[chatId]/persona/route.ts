import { NextResponse } from "next/server";
import { handleError } from "@/lib/apiError";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import * as waSuggestionService from "@/services/waSuggestionService";

export const runtime = "nodejs";

type Params = { params: Promise<{ chatId: string }> };

export async function GET(_request: Request, { params }: Params) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json({ error: "Supabase not configured" }, { status: 503 });
  }
  try {
    const { chatId } = await params;
    const persona = await waSuggestionService.getResolvedPersonaForChat(chatId);
    return NextResponse.json(persona);
  } catch (err) {
    if (err instanceof Error && err.message === "Not authenticated") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    return handleError(err);
  }
}
