import {
  downloadMediaMessage,
  getContentType,
  normalizeMessageContent,
  type proto,
  type WAMessage,
  type WASocket,
} from "@whiskeysockets/baileys";
import type { SupabaseClient } from "@supabase/supabase-js";
import pino from "pino";
import type { WorkerEnv } from "./env.js";
import type { WaMessageType, WorkerDatabase } from "./supabase.js";

const logger = pino({ level: process.env.LOG_LEVEL ?? "info" });

const BUCKET = "wa-media";

function extensionForMime(mime: string): string {
  if (mime.includes("jpeg") || mime.includes("jpg")) return "jpg";
  if (mime.includes("png")) return "png";
  if (mime.includes("webp")) return "webp";
  if (mime.includes("ogg")) return "ogg";
  if (mime.includes("mpeg") || mime.includes("mp3")) return "mp3";
  if (mime.includes("mp4")) return "mp4";
  if (mime.includes("pdf")) return "pdf";
  return "bin";
}

function isMediaMessage(msg: WAMessage): boolean {
  const type = getContentType(normalizeMessageContent(msg.message ?? undefined));
  return (
    type === "imageMessage" ||
    type === "audioMessage" ||
    type === "videoMessage" ||
    type === "documentMessage" ||
    type === "stickerMessage"
  );
}

async function transcribeAudio(buffer: Buffer, mime: string, apiKey: string): Promise<string | null> {
  const blob = new Blob([new Uint8Array(buffer)], { type: mime });
  const form = new FormData();
  form.append("file", blob, `audio.${extensionForMime(mime)}`);
  form.append("model", "whisper-1");

  const res = await fetch("https://api.openai.com/v1/audio/transcriptions", {
    method: "POST",
    headers: { Authorization: `Bearer ${apiKey}` },
    body: form,
  });

  if (!res.ok) {
    const err = await res.text();
    logger.warn({ status: res.status, err }, "Whisper transcription failed");
    return null;
  }

  const data = (await res.json()) as { text?: string };
  return data.text?.trim() ?? null;
}

async function describeImage(
  buffer: Buffer,
  mime: string,
  env: WorkerEnv,
): Promise<string | null> {
  const base64 = buffer.toString("base64");
  const dataUrl = `data:${mime};base64,${base64}`;

  if (env.OPENAI_API_KEY) {
    const res = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${env.OPENAI_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "gpt-4o-mini",
        max_tokens: 300,
        messages: [
          {
            role: "user",
            content: [
              {
                type: "text",
                text: "Describe this WhatsApp image in 1-2 sentences for chat context. Be factual and concise.",
              },
              { type: "image_url", image_url: { url: dataUrl } },
            ],
          },
        ],
      }),
    });

    if (!res.ok) {
      logger.warn({ status: res.status }, "OpenAI vision failed");
      return null;
    }

    const json = (await res.json()) as {
      choices?: { message?: { content?: string } }[];
    };
    return json.choices?.[0]?.message?.content?.trim() ?? null;
  }

  if (env.GOOGLE_GENERATIVE_AI_API_KEY) {
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${env.GOOGLE_GENERATIVE_AI_API_KEY}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [
            {
              parts: [
                { text: "Describe this image in 1-2 sentences for chat context." },
                { inline_data: { mime_type: mime, data: base64 } },
              ],
            },
          ],
        }),
      },
    );

    if (!res.ok) {
      logger.warn({ status: res.status }, "Gemini vision failed");
      return null;
    }

    const json = (await res.json()) as {
      candidates?: { content?: { parts?: { text?: string }[] } }[];
    };
    return json.candidates?.[0]?.content?.parts?.[0]?.text?.trim() ?? null;
  }

  return null;
}

export async function processMessageMedia(
  socket: WASocket,
  supabase: SupabaseClient<WorkerDatabase>,
  accountId: string,
  chatId: string,
  dbMessageId: string,
  msg: WAMessage,
  messageType: WaMessageType,
  env: WorkerEnv,
): Promise<void> {
  if (!isMediaMessage(msg)) return;

  const waKeyId = msg.key.id;
  if (!waKeyId) return;

  try {
    const buffer = await downloadMediaMessage(
      msg,
      "buffer",
      {},
      {
        logger,
        reuploadRequest: (m) => socket.updateMediaMessage(m),
      },
    );

    const content = normalizeMessageContent(msg.message ?? undefined);
    const mediaType = getContentType(content ?? undefined);
    let mime = "application/octet-stream";
    if (mediaType === "imageMessage") mime = content?.imageMessage?.mimetype ?? "image/jpeg";
    if (mediaType === "audioMessage") mime = content?.audioMessage?.mimetype ?? "audio/ogg";
    if (mediaType === "videoMessage") mime = content?.videoMessage?.mimetype ?? "video/mp4";
    if (mediaType === "documentMessage") {
      mime = content?.documentMessage?.mimetype ?? "application/octet-stream";
    }
    if (mediaType === "stickerMessage") mime = content?.stickerMessage?.mimetype ?? "image/webp";

    const ext = extensionForMime(mime);
    const path = `${accountId}/${chatId}/${waKeyId}.${ext}`;

    const { error: uploadError } = await supabase.storage
      .from(BUCKET)
      .upload(path, buffer, { contentType: mime, upsert: true });

    if (uploadError) {
      logger.error({ err: uploadError, path }, "Media upload failed");
      return;
    }

    const { data: urlData } = supabase.storage.from(BUCKET).getPublicUrl(path);
    const media_url = urlData.publicUrl;

    let transcript: string | null = null;
    let bodyUpdate: string | null = null;

    const existingBody =
      content?.conversation ??
      content?.extendedTextMessage?.text ??
      content?.imageMessage?.caption ??
      content?.videoMessage?.caption ??
      content?.documentMessage?.caption ??
      null;

    if (messageType === "audio" && env.OPENAI_API_KEY) {
      transcript = await transcribeAudio(buffer, mime, env.OPENAI_API_KEY);
    } else if (messageType === "image" && !existingBody?.trim()) {
      const description = await describeImage(buffer, mime, env);
      if (description) bodyUpdate = description;
    }

    const updates: Record<string, unknown> = {
      media_url,
      media_mime: mime,
    };
    if (transcript) updates.transcript = transcript;
    if (bodyUpdate) updates.body = bodyUpdate;

    const { error: updateError } = await supabase
      .from("wa_messages")
      .update(updates)
      .eq("id", dbMessageId);

    if (updateError) {
      logger.error({ err: updateError, dbMessageId }, "Failed to update message media fields");
    } else {
      logger.info({ dbMessageId, messageType }, "Media processed");
    }
  } catch (err) {
    logger.error({ err, dbMessageId }, "Media processing failed");
  }
}
