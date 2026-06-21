import { NextResponse } from "next/server";
import { handleError } from "@/lib/apiError";
import { RateLimitError } from "@/lib/errors";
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
    const suggestion = await waSuggestionService.getSuggestionForChat(chatId);
    return NextResponse.json({ suggestion });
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

export async function POST(request: Request, { params }: Params) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json({ error: "Supabase not configured" }, { status: 503 });
  }
  try {
    const { chatId } = await params;
    const { searchParams } = new URL(request.url);
    const force = searchParams.get("force") === "true";

    const suggestion = await waSuggestionService.generateSuggestionForChat(chatId, {
      force,
    });
    return NextResponse.json({ suggestion });
  } catch (err) {
    if (err instanceof Error && err.message === "Not authenticated") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    if (err instanceof Error && err.message === "Chat not found") {
      return NextResponse.json({ error: err.message }, { status: 404 });
    }
    if (err instanceof RateLimitError) {
      return handleError(err);
    }
    if (err instanceof Error) {
      return NextResponse.json({ error: err.message }, { status: 400 });
    }
    return handleError(err);
  }
}
