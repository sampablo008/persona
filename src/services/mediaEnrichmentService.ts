import "server-only";

import { generateText } from "ai";
import { resolvePersonaForChat } from "@/lib/waPersonaResolve";
import { resolvePersonaModel } from "@/lib/suggestionModel";
import { createClient } from "@/lib/supabase/server";
import type { Agent } from "@/schemas/agent";
import * as waChatRepo from "@/repositories/waChatRepo";
import * as waMessageRepo from "@/repositories/waMessageRepo";
import type { WaMessage } from "@/schemas/wa";

async function requireMessageAccess(messageId: string) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw new Error("Not authenticated");

  const message = await waMessageRepo.getMessageById(supabase, messageId);
  if (!message) throw new Error("Message not found");

  const chat = await waChatRepo.getChatById(supabase, message.chat_id);
  if (!chat) throw new Error("Chat not found");

  const { data: account } = await supabase
    .from("wa_accounts")
    .select("user_id")
    .eq("id", chat.wa_account_id)
    .maybeSingle();

  if (!account || account.user_id !== user.id) throw new Error("Message not found");

  return { supabase, user, message, chat };
}

// Audio transcription is disabled: OpenRouter has no speech-to-text endpoint.
// Wire a dedicated STT provider here if voice-note transcription is needed.
async function transcribeFromUrl(_mediaUrl: string, _mime: string): Promise<string | null> {
  return null;
}

async function describeImageFromUrl(
  mediaUrl: string,
  agent: Agent,
): Promise<string | null> {
  const resolved = resolvePersonaModel(agent);
  if (!resolved) return null;

  const result = await generateText({
    model: resolved.model,
    messages: [
      {
        role: "user",
        content: [
          {
            type: "text",
            text: "Describe this WhatsApp image in 1-2 sentences for chat context. Be factual and concise.",
          },
          { type: "image", image: new URL(mediaUrl) },
        ],
      },
    ],
    maxOutputTokens: 300,
  });

  return result.text.trim() || null;
}

export async function enrichMessageMedia(messageId: string): Promise<WaMessage> {
  const { supabase, user, message, chat } = await requireMessageAccess(messageId);
  const persona = await resolvePersonaForChat(supabase, user.id, chat);
  const agent = persona.agent;

  if (!message.media_url) {
    throw new Error("Message has no media to process");
  }

  const mime = message.media_mime ?? "application/octet-stream";
  const updates: { transcript?: string; body?: string } = {};

  if (message.message_type === "audio" && !message.transcript) {
    const transcript = await transcribeFromUrl(message.media_url, mime);
    if (transcript) updates.transcript = transcript;
  }

  if (message.message_type === "image" && !message.body?.trim() && agent) {
    const description = await describeImageFromUrl(message.media_url, agent);
    if (description) updates.body = description;
  }

  if (Object.keys(updates).length === 0) {
    throw new Error("Could not enrich media — check API keys or media type");
  }

  return waMessageRepo.updateMessage(supabase, messageId, updates);
}
