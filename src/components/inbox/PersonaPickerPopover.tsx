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
        className="flex max-w-[200px] items-center gap-1.5 rounded-full border border-primary/30 bg-primary/10 px-3 py-1 text-xs font-medium text-primary disabled:opacity-50"
      >
        <span className="truncate">{label ? `🎭 ${label}` : "+ Set persona"}</span>
        <span className="shrink-0">▾</span>
      </button>

      {open ? (
        <div className="absolute right-0 z-30 mt-1 w-72 rounded-lg border border-border bg-surface py-1 shadow-lg">
          <button
            type="button"
            className="w-full px-3 py-2 text-left text-sm hover:bg-surface-2"
            onClick={() => {
              onSelect(null);
              setOpen(false);
            }}
          >
            <span className="font-medium">Inherit default</span>
            {resolved?.personaName && !personaId ? (
              <span className="mt-0.5 block text-xs text-muted-fg">
                → {resolved.personaName}
              </span>
            ) : null}
          </button>
          <div className="my-1 border-t border-border" />
          <div className="max-h-56 overflow-y-auto">
            {agents.map((a) => (
              <button
                key={a.id}
                type="button"
                className={`w-full px-3 py-2 text-left text-sm hover:bg-surface-2 ${
                  personaId === a.id ? "bg-primary/10" : ""
                }`}
                onClick={() => {
                  onSelect(a.id);
                  setOpen(false);
                }}
              >
                <span className="font-medium">{a.name}</span>
                <span className="mt-0.5 block text-xs text-muted-fg">{tagline(a)}</span>
                <span className="mt-0.5 block text-[10px] text-muted-fg">
                  {a.provider} · {a.model}
                </span>
              </button>
            ))}
          </div>
          {agents.length === 0 ? (
            <p className="px-3 py-2 text-xs text-muted-fg">No personas yet. Ask an admin to create one.</p>
          ) : null}
          {isAdmin ? (
            <>
              <div className="my-1 border-t border-border" />
              <a
                href="/admin/personas"
                className="block px-3 py-2 text-xs text-primary hover:underline"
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
