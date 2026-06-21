"use client";

import { useEffect, useRef, useState } from "react";
import type { Agent } from "@/schemas/agent";

type ResolvedPersona = {
  personaId: string | null;
  personaName: string | null;
  source: string;
};

type PersonaPickerPopoverProps = {
  chatId: string;
  agents: Agent[];
  personaId: string;
  resolved: ResolvedPersona | null;
  disabled?: boolean;
  isAdmin?: boolean;
  onSelect: (personaId: string | null) => void;
};

function tagline(agent: Agent): string {
  const text = agent.personaCore || agent.personaRaw;
  return text.length > 60 ? `${text.slice(0, 60)}…` : text;
}

export function PersonaPickerPopover({
  agents,
  personaId,
  resolved,
  disabled,
  isAdmin,
  onSelect,
}: PersonaPickerPopoverProps) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    function onDoc(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", onDoc);
    return () => document.removeEventListener("mousedown", onDoc);
  }, [open]);

  const label =
    agents.find((a) => a.id === personaId)?.name ??
    resolved?.personaName ??
    (personaId ? "Persona" : null);

  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        disabled={disabled}
        onClick={() => setOpen((v) => !v)}
        className="flex max-w-[200px] items-center gap-1.5 rounded-full border border-violet-300 bg-violet-50 px-3 py-1 text-xs font-medium text-violet-800 disabled:opacity-50 dark:border-violet-800 dark:bg-violet-950/50 dark:text-violet-200"
      >
        <span className="truncate">{label ? `🎭 ${label}` : "+ Set persona"}</span>
        <span className="shrink-0">▾</span>
      </button>

      {open ? (
        <div className="absolute right-0 z-30 mt-1 w-72 rounded-lg border border-zinc-200 bg-white py-1 shadow-lg dark:border-zinc-700 dark:bg-zinc-900">
          <button
            type="button"
            className="w-full px-3 py-2 text-left text-sm hover:bg-zinc-50 dark:hover:bg-zinc-800"
            onClick={() => {
              onSelect(null);
              setOpen(false);
            }}
          >
            <span className="font-medium">Inherit default</span>
            {resolved?.personaName && !personaId ? (
              <span className="mt-0.5 block text-xs text-zinc-500">
                → {resolved.personaName}
              </span>
            ) : null}
          </button>
          <div className="my-1 border-t border-zinc-100 dark:border-zinc-800" />
          <div className="max-h-56 overflow-y-auto">
            {agents.map((a) => (
              <button
                key={a.id}
                type="button"
                className={`w-full px-3 py-2 text-left text-sm hover:bg-zinc-50 dark:hover:bg-zinc-800 ${
                  personaId === a.id ? "bg-violet-50 dark:bg-violet-950/40" : ""
                }`}
                onClick={() => {
                  onSelect(a.id);
                  setOpen(false);
                }}
              >
                <span className="font-medium">{a.name}</span>
                <span className="mt-0.5 block text-xs text-zinc-500">{tagline(a)}</span>
                <span className="mt-0.5 block text-[10px] text-zinc-400">
                  {a.provider} · {a.model}
                </span>
              </button>
            ))}
          </div>
          {agents.length === 0 ? (
            <p className="px-3 py-2 text-xs text-zinc-500">No personas yet. Ask an admin to create one.</p>
          ) : null}
          {isAdmin ? (
            <>
              <div className="my-1 border-t border-zinc-100 dark:border-zinc-800" />
              <a
                href="/admin/personas"
                className="block px-3 py-2 text-xs text-blue-600 hover:underline dark:text-blue-400"
              >
                Manage personas →
              </a>
            </>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
