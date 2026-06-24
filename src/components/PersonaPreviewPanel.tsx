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
    <div className="rounded-xl border border-primary/30 bg-primary/5 p-4">
      <h2 className="font-medium text-primary">How it sounds</h2>
      <p className="mt-1 text-xs text-muted-fg">
        {agent.name} · {agent.provider}/{agent.model}
      </p>
      <p className="mt-3 line-clamp-4 text-sm text-muted-fg">
        {agent.personaCore}
      </p>

      {chatId ? (
        <div className="mt-4 space-y-2">
          <textarea
            rows={2}
            value={sampleMessage}
            onChange={(e) => setSampleMessage(e.target.value)}
            placeholder="Sample inbound message (optional)"
            className="w-full rounded-md border border-input bg-surface px-2 py-1.5 text-sm"
          />
          <button
            type="button"
            disabled={loading}
            onClick={handlePreview}
            className="rounded-md bg-primary px-3 py-1.5 text-sm text-on-primary disabled:opacity-50"
          >
            {loading ? "Generating…" : "Test with chat history"}
          </button>
        </div>
      ) : (
        <p className="mt-4 text-xs text-muted-fg">
          Save the persona, then test from a WhatsApp chat via Inbox → Test persona.
        </p>
      )}

      {error ? <p className="mt-3 text-sm text-destructive">{error}</p> : null}
      {result ? (
        <div className="mt-4 space-y-2 rounded-lg border border-border bg-surface p-3 text-sm">
          {result.context_summary ? (
            <p className="text-xs text-muted-fg">{result.context_summary}</p>
          ) : null}
          <p>{result.reply}</p>
        </div>
      ) : null}
    </div>
  );
}
