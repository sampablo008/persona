"use client";

import Link from "next/link";
import type { Agent } from "@/schemas/agent";

function initials(name: string): string {
  return name
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() ?? "")
    .join("");
}

function tagline(agent: Agent): string {
  const text = agent.personaCore || agent.personaRaw;
  return text.length > 120 ? `${text.slice(0, 120)}…` : text;
}

type PersonaCardProps = {
  agent: Agent;
  onDelete?: (id: string) => void;
};

export function PersonaCard({ agent, onDelete }: PersonaCardProps) {
  return (
    <article className="flex flex-col rounded-xl border border-border bg-surface p-4">
      <div className="flex items-start gap-3">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary/10 text-sm font-semibold text-primary">
          {initials(agent.name)}
        </div>
        <div className="min-w-0 flex-1">
          <h3 className="truncate font-medium">{agent.name}</h3>
          <p className="mt-0.5 text-xs text-muted-fg">
            {agent.provider} · {agent.model}
          </p>
        </div>
      </div>
      <p className="mt-3 line-clamp-2 flex-1 text-sm text-muted-fg">
        {tagline(agent)}
      </p>
      <div className="mt-4 flex flex-wrap gap-3 text-sm">
        <Link
          href={`/admin/personas/${agent.id}`}
          className="text-primary hover:underline"
        >
          Edit
        </Link>
        {onDelete ? (
          <button
            type="button"
            onClick={() => onDelete(agent.id)}
            className="text-destructive hover:underline"
          >
            Delete
          </button>
        ) : null}
      </div>
    </article>
  );
}
