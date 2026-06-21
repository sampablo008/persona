import { NextResponse } from "next/server";
import { z } from "zod";
import { handleError } from "@/lib/apiError";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import * as waSuggestionService from "@/services/waSuggestionService";

export const runtime = "nodejs";

const PreviewSchema = z.object({
  sample_message: z.string().trim().min(1).max(2000).optional(),
});

type Params = { params: Promise<{ chatId: string }> };

export async function POST(request: Request, { params }: Params) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json({ error: "Supabase not configured" }, { status: 503 });
  }
  try {
    const { chatId } = await params;
    const body: unknown = await request.json().catch(() => ({}));
    const parsed = PreviewSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid request" }, { status: 400 });
    }

    const result = await waSuggestionService.previewSuggestionsForChat(
      chatId,
      parsed.data.sample_message,
    );
    return NextResponse.json(result);
  } catch (err) {
    if (err instanceof Error && err.message === "Not authenticated") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    if (err instanceof Error) {
      return NextResponse.json({ error: err.message }, { status: 400 });
    }
    return handleError(err);
  }
}
