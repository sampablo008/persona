"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useToast } from "@/components/Toast";
import type { Agent } from "@/schemas/agent";

type WaUsage = {
  suggestions: { used: number; cap: number };
  sendLimitPerMinute: number;
  redactPii: boolean;
  dailySuggestionCap: number;
};

type AiSettingsResponse = {
  default_persona_id?: string | null;
  redact_pii?: boolean;
  daily_suggestion_cap?: number;
};

export function AiSettingsForm() {
  const { showToast } = useToast();
  const [agents, setAgents] = useState<Agent[]>([]);
  const [defaultPersonaId, setDefaultPersonaId] = useState("");
  const [redactPii, setRedactPii] = useState(true);
  const [dailyCap, setDailyCap] = useState(200);
  const [usage, setUsage] = useState<WaUsage | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    async function load() {
      try {
        const [agentsRes, settingsRes, usageRes] = await Promise.all([
          fetch("/api/agents"),
          fetch("/api/wa/settings"),
          fetch("/api/wa/usage"),
        ]);
        if (agentsRes.ok) {
          const json = (await agentsRes.json()) as { agents: Agent[] };
          setAgents(json.agents ?? []);
        }
        if (settingsRes.ok) {
          const settings = (await settingsRes.json()) as AiSettingsResponse;
          setDefaultPersonaId(settings.default_persona_id ?? "");
          setRedactPii(settings.redact_pii ?? true);
          setDailyCap(settings.daily_suggestion_cap ?? 200);
        }
        if (usageRes.ok) {
          setUsage((await usageRes.json()) as WaUsage);
        }
      } finally {
        setLoading(false);
      }
    }
    void load();
  }, []);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch("/api/wa/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          default_persona_id: defaultPersonaId || null,
          redact_pii: redactPii,
          daily_suggestion_cap: dailyCap,
        }),
      });
      if (!res.ok) {
        const data = (await res.json()) as { error?: string };
        throw new Error(data.error ?? "Save failed");
      }
      showToast("Settings saved", "success");
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Save failed", "error");
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return <p className="text-zinc-500">Loading…</p>;
  }

  return (
    <form onSubmit={handleSave} className="max-w-lg space-y-6">
      {usage ? (
        <div className="rounded-lg border border-zinc-200 p-4 text-sm dark:border-zinc-800">
          <p>
            Suggestions today:{" "}
            <strong>
              {usage.suggestions.used} / {usage.suggestions.cap}
            </strong>
          </p>
          <p className="mt-1 text-zinc-500">
            Send limit: {usage.sendLimitPerMinute} messages/min per account
          </p>
        </div>
      ) : null}

      <div className="space-y-4">
        <label className="block space-y-1">
          <span className="text-sm font-medium">Default persona</span>
          <select
            value={defaultPersonaId}
            onChange={(e) => setDefaultPersonaId(e.target.value)}
            className="w-full rounded-md border border-zinc-300 px-3 py-2 text-sm dark:border-zinc-700 dark:bg-zinc-900"
          >
            <option value="">None (first available)</option>
            {agents.map((a) => (
              <option key={a.id} value={a.id}>
                {a.name}
              </option>
            ))}
          </select>
          <p className="text-xs text-zinc-500">
            Used when a chat has no persona override (Inherit default).
          </p>
        </label>

        <label className="flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={redactPii}
            onChange={(e) => setRedactPii(e.target.checked)}
          />
          Redact PII before sending text to LLM providers
        </label>

        <label className="block space-y-1">
          <span className="text-sm font-medium">Daily suggestion cap</span>
          <input
            type="number"
            min={1}
            max={1000}
            value={dailyCap}
            onChange={(e) => setDailyCap(Number(e.target.value))}
            className="w-full rounded-md border border-zinc-300 px-3 py-2 text-sm dark:border-zinc-700 dark:bg-zinc-900"
          />
        </label>

        {agents.length === 0 ? (
          <p className="text-sm text-amber-700 dark:text-amber-300">
            No personas yet.{" "}
            <Link href="/admin/personas/new" className="underline">
              Create one
            </Link>
            .
          </p>
        ) : null}
      </div>

      <button
        type="submit"
        disabled={saving}
        className="rounded-md bg-zinc-900 px-4 py-2 text-sm text-white disabled:opacity-50 dark:bg-zinc-100 dark:text-zinc-900"
      >
        {saving ? "Saving…" : "Save"}
      </button>
    </form>
  );
}
