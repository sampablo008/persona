"use client";

import { useEffect, useState } from "react";
import { useToast } from "@/components/Toast";
import type { Agent } from "@/schemas/agent";

export function UserDefaultPersona() {
  const { showToast } = useToast();
  const [agents, setAgents] = useState<Agent[]>([]);
  const [personaId, setPersonaId] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    async function load() {
      try {
        const [agentsRes, settingsRes] = await Promise.all([
          fetch("/api/agents"),
          fetch("/api/wa/settings"),
        ]);
        if (agentsRes.ok) {
          const json = (await agentsRes.json()) as { agents: Agent[] };
          setAgents(json.agents ?? []);
        }
        if (settingsRes.ok) {
          const s = (await settingsRes.json()) as { default_persona_id?: string | null };
          setPersonaId(s.default_persona_id ?? "");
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
        body: JSON.stringify({ default_persona_id: personaId || null }),
      });
      if (!res.ok) {
        const data = (await res.json()) as { error?: string };
        throw new Error(data.error ?? "Save failed");
      }
      showToast("Default persona updated", "success");
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Save failed", "error");
    } finally {
      setSaving(false);
    }
  }

  if (loading) return <p className="text-sm text-zinc-500">Loading…</p>;

  if (agents.length === 0) {
    return (
      <p className="rounded-lg border border-dashed border-zinc-300 p-4 text-sm text-zinc-500 dark:border-zinc-700">
        No personas available yet. An admin must create personas before you can set a default.
      </p>
    );
  }

  return (
    <form
      id="default-persona"
      onSubmit={handleSave}
      className="max-w-lg scroll-mt-6 space-y-3 rounded-lg border border-zinc-200 p-4 dark:border-zinc-800"
    >
      <div>
        <h2 className="text-sm font-medium">Default persona</h2>
        <p className="mt-1 text-xs text-zinc-500">
          Used in inbox when a chat is set to &quot;Inherit default&quot;.
        </p>
      </div>
      <select
        value={personaId}
        onChange={(e) => setPersonaId(e.target.value)}
        className="w-full rounded-md border border-zinc-300 px-3 py-2 text-sm dark:border-zinc-700 dark:bg-zinc-900"
      >
        <option value="">None (first available)</option>
        {agents.map((a) => (
          <option key={a.id} value={a.id}>
            {a.name}
          </option>
        ))}
      </select>
      <button
        type="submit"
        disabled={saving}
        className="rounded-md bg-zinc-900 px-3 py-1.5 text-sm text-white disabled:opacity-50 dark:bg-zinc-100 dark:text-zinc-900"
      >
        {saving ? "Saving…" : "Save default"}
      </button>
    </form>
  );
}
