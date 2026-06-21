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
    <article className="flex flex-col rounded-xl border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900">
      <div className="flex items-start gap-3">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-violet-100 text-sm font-semibold text-violet-800 dark:bg-violet-950 dark:text-violet-200">
          {initials(agent.name)}
        </div>
        <div className="min-w-0 flex-1">
          <h3 className="truncate font-medium">{agent.name}</h3>
          <p className="mt-0.5 text-xs text-zinc-500">
            {agent.provider} · {agent.model}
          </p>
        </div>
      </div>
      <p className="mt-3 line-clamp-2 flex-1 text-sm text-zinc-600 dark:text-zinc-400">
        {tagline(agent)}
      </p>
      <div className="mt-4 flex flex-wrap gap-3 text-sm">
        <Link
          href={`/admin/personas/${agent.id}`}
          className="text-blue-600 hover:underline dark:text-blue-400"
        >
          Edit
        </Link>
        {onDelete ? (
          <button
            type="button"
            onClick={() => onDelete(agent.id)}
            className="text-red-600 hover:underline dark:text-red-400"
          >
            Delete
          </button>
        ) : null}
      </div>
    </article>
  );
}
