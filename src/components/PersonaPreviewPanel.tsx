"use client";

import { useState } from "react";
import type { Agent } from "@/schemas/agent";

type PreviewResult = {
  context_summary: string;
  reply: string;
  personaId: string | null;
  personaName: string | null;
  personaSource: string;
  model: string;
};

type PersonaPreviewPanelProps = {
  agent: Agent;
  chatId?: string;
};

export function PersonaPreviewPanel({ agent, chatId }: PersonaPreviewPanelProps) {
  const [sampleMessage, setSampleMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<PreviewResult | null>(null);

  async function handlePreview() {
    if (!chatId) {
      setError("Open a WhatsApp chat in the inbox to preview with real history.");
      return;
    }
    setLoading(true);
    setError(null);
    setResult(null);
    try {
      const res = await fetch(`/api/wa/chats/${chatId}/preview`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sample_message: sampleMessage.trim() || undefined,
        }),
      });
      const data = (await res.json()) as PreviewResult & { error?: string };
      if (!res.ok) throw new Error(data.error ?? "Preview failed");
      setResult(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Preview failed");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="rounded-xl border border-violet-200 bg-violet-50/50 p-4 dark:border-violet-900 dark:bg-violet-950/30">
      <h2 className="font-medium text-violet-900 dark:text-violet-200">How it sounds</h2>
      <p className="mt-1 text-xs text-zinc-500">
        {agent.name} · {agent.provider}/{agent.model}
      </p>
      <p className="mt-3 line-clamp-4 text-sm text-zinc-600 dark:text-zinc-400">
        {agent.personaCore}
      </p>

      {chatId ? (
        <div className="mt-4 space-y-2">
          <textarea
            rows={2}
            value={sampleMessage}
            onChange={(e) => setSampleMessage(e.target.value)}
            placeholder="Sample inbound message (optional)"
            className="w-full rounded-md border border-zinc-300 px-2 py-1.5 text-sm dark:border-zinc-700 dark:bg-zinc-900"
          />
          <button
            type="button"
            disabled={loading}
            onClick={handlePreview}
            className="rounded-md bg-violet-600 px-3 py-1.5 text-sm text-white disabled:opacity-50"
          >
            {loading ? "Generating…" : "Test with chat history"}
          </button>
        </div>
      ) : (
        <p className="mt-4 text-xs text-zinc-500">
          Save the persona, then test from a WhatsApp chat via Inbox → Test persona.
        </p>
      )}

      {error ? <p className="mt-3 text-sm text-red-600">{error}</p> : null}
      {result ? (
        <div className="mt-4 space-y-2 rounded-lg border border-zinc-200 bg-white p-3 text-sm dark:border-zinc-700 dark:bg-zinc-900">
          {result.context_summary ? (
            <p className="text-xs text-zinc-500">{result.context_summary}</p>
          ) : null}
          <p>{result.reply}</p>
        </div>
      ) : null}
    </div>
  );
}
