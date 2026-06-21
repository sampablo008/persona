"use client";

import Link from "next/link";
import { useMemo, useState, useEffect } from "react";
import { PersonaCard } from "@/components/PersonaCard";
import { ProviderSettings } from "@/components/ProviderSettings";
import { LoadingSkeleton } from "@/components/LoadingSkeleton";
import { useToast } from "@/components/Toast";
import { useAgents } from "@/hooks/useAgents";

export default function AdminPersonasPage() {
  const { data, isLoading, error, refetch } = useAgents();
  const { showToast } = useToast();
  const [search, setSearch] = useState("");

  useEffect(() => {
    if (error) showToast(error, "error");
  }, [error, showToast]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return data;
    return data.filter((a) => a.name.toLowerCase().includes(q));
  }, [data, search]);

  async function handleDelete(id: string) {
    if (!confirm("Delete this persona?")) return;
    const res = await fetch(`/api/agents/${id}`, { method: "DELETE" });
    if (!res.ok) {
      showToast("Failed to delete persona", "error");
      return;
    }
    showToast("Persona deleted", "success");
    await refetch();
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold">Personas</h1>
          <p className="mt-1 text-sm text-zinc-500">
            {data.length} voice{data.length === 1 ? "" : "s"} — users pick these in WhatsApp chats.
          </p>
        </div>
        <Link
          href="/admin/personas/new"
          className="rounded-md bg-zinc-900 px-4 py-2 text-sm text-white dark:bg-zinc-100 dark:text-zinc-900"
        >
          New persona
        </Link>
      </div>

      <input
        type="search"
        placeholder="Search personas…"
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        className="w-full max-w-sm rounded-md border border-zinc-300 px-3 py-2 text-sm dark:border-zinc-700 dark:bg-zinc-900"
      />

      <details className="rounded-lg border border-zinc-200 p-3 dark:border-zinc-800">
        <summary className="cursor-pointer text-sm font-medium">LLM provider status</summary>
        <div className="mt-3">
          <ProviderSettings compact />
        </div>
      </details>

      {isLoading ? <LoadingSkeleton variant="table" rows={3} /> : null}

      {!isLoading && filtered.length === 0 ? (
        <div className="rounded-xl border border-dashed border-zinc-300 p-10 text-center dark:border-zinc-700">
          <p className="text-zinc-600 dark:text-zinc-400">
            {data.length === 0
              ? "Create your first persona to power AI replies in WhatsApp."
              : "No personas match your search."}
          </p>
          {data.length === 0 ? (
            <Link
              href="/admin/personas/new"
              className="mt-4 inline-block rounded-md bg-violet-600 px-4 py-2 text-sm text-white"
            >
              + New persona
            </Link>
          ) : null}
        </div>
      ) : null}

      {!isLoading && filtered.length > 0 ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((agent) => (
            <PersonaCard key={agent.id} agent={agent} onDelete={handleDelete} />
          ))}
        </div>
      ) : null}
    </div>
  );
}
