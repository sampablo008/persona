"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { AgentForm } from "@/components/AgentForm";
import { PersonaPreviewPanel } from "@/components/PersonaPreviewPanel";
import { LoadingSkeleton } from "@/components/LoadingSkeleton";
import { useToast } from "@/components/Toast";
import type { Agent } from "@/schemas/agent";

export default function AdminEditPersonaPage() {
  const params = useParams<{ id: string }>();
  const { showToast } = useToast();
  const [agent, setAgent] = useState<Agent | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      setIsLoading(true);
      try {
        const agentRes = await fetch(`/api/agents/${params.id}`);
        if (!agentRes.ok) throw new Error("Persona not found");
        const agentJson = (await agentRes.json()) as { agent: Agent };
        if (!cancelled) setAgent(agentJson.agent);
      } catch (err) {
        if (!cancelled) {
          showToast(
            err instanceof Error ? err.message : "Failed to load persona",
            "error",
          );
        }
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    }

    void load();
    return () => {
      cancelled = true;
    };
  }, [params.id, showToast]);

  if (isLoading) {
    return (
      <div className="space-y-6">
        <h1 className="text-2xl font-semibold tracking-tight text-foreground">Edit persona</h1>
        <LoadingSkeleton variant="form" rows={6} />
      </div>
    );
  }

  if (!agent) {
    return <p className="text-muted-fg">Persona not found.</p>;
  }

  return (
    <div className="space-y-8">
      <h1 className="text-2xl font-semibold">Edit persona</h1>

      <div className="grid gap-8 lg:grid-cols-2">
        <AgentForm mode="edit" initial={agent} />
        <PersonaPreviewPanel agent={agent} />
      </div>
    </div>
  );
}
