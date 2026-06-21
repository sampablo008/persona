import { NextResponse } from "next/server";
import { z } from "zod";
import { handleError } from "@/lib/apiError";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import * as waInboxService from "@/services/waInboxService";

export const runtime = "nodejs";

const SettingsSchema = z.object({
  ai_enabled: z.boolean().optional(),
  persona_id: z.string().nullable().optional(),
  is_archived: z.boolean().optional(),
});

type Params = { params: Promise<{ chatId: string }> };

export async function PATCH(request: Request, { params }: Params) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json({ error: "Supabase not configured" }, { status: 503 });
  }
  try {
    const { chatId } = await params;
    const body: unknown = await request.json();
    const parsed = SettingsSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid request" }, { status: 400 });
    }

    const chat = await waInboxService.updateChatSettings(chatId, parsed.data);
    return NextResponse.json(chat);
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
