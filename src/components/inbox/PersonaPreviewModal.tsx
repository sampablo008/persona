"use client";

import { useEffect, useState } from "react";

type PreviewResult = {
  context_summary: string;
  reply: string;
  personaId: string | null;
  personaName: string | null;
  personaSource: string;
  model: string;
};

type PersonaPreviewModalProps = {
  chatId: string;
  open: boolean;
  onClose: () => void;
  onUseSuggestion?: (text: string) => void;
};

export function PersonaPreviewModal({
  chatId,
  open,
  onClose,
  onUseSuggestion,
}: PersonaPreviewModalProps) {
  const [sampleMessage, setSampleMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<PreviewResult | null>(null);

  useEffect(() => {
    if (!open) {
      setResult(null);
      setError(null);
      setSampleMessage("");
    }
  }, [open]);

  async function handlePreview() {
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

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-xl border border-zinc-200 bg-white p-6 shadow-xl dark:border-zinc-800 dark:bg-zinc-900">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 className="text-lg font-semibold">Test persona</h2>
            <p className="mt-1 text-sm text-zinc-500">
              Preview a summarized reply without sending. Uses chat history + persona RAG.
            </p>
          </div>
          <button type="button" onClick={onClose} className="text-zinc-400 hover:text-zinc-700">
            ✕
          </button>
        </div>

        <div className="mt-4 space-y-3">
          <label className="block text-sm font-medium">Sample inbound message (optional)</label>
          <textarea
            value={sampleMessage}
            onChange={(e) => setSampleMessage(e.target.value)}
            placeholder="Leave empty to use the last message from them…"
            rows={3}
            className="w-full rounded-md border border-zinc-300 px-3 py-2 text-sm dark:border-zinc-700 dark:bg-zinc-950"
          />
          <button
            type="button"
            disabled={loading}
            onClick={handlePreview}
            className="rounded-md bg-violet-600 px-4 py-2 text-sm text-white disabled:opacity-50"
          >
            {loading ? "Generating…" : "Generate preview"}
          </button>
        </div>

        {error ? <p className="mt-4 text-sm text-red-600">{error}</p> : null}

        {result ? (
          <div className="mt-6 space-y-3">
            <p className="text-xs text-zinc-500">
              Persona: <strong>{result.personaName ?? "None"}</strong> ({result.personaSource}) ·{" "}
              {result.model}
            </p>
            {result.context_summary ? (
              <p className="text-sm text-zinc-600 dark:text-zinc-400">{result.context_summary}</p>
            ) : null}
            <div className="flex items-start justify-between gap-2 rounded-lg border border-zinc-200 p-3 dark:border-zinc-700">
              <p className="text-sm">{result.reply}</p>
              {onUseSuggestion ? (
                <button
                  type="button"
                  onClick={() => {
                    onUseSuggestion(result.reply);
                    onClose();
                  }}
                  className="shrink-0 text-xs text-blue-600 hover:underline dark:text-blue-400"
                >
                  Use
                </button>
              ) : null}
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
}
