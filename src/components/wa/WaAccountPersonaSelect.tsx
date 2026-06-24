"use client";

import type { Agent } from "@/schemas/agent";
import type { WaAccount } from "@/schemas/wa";

type WaAccountPersonaSelectProps = {
  account: WaAccount;
  agents: Agent[];
  onUpdated: () => void;
};

export function WaAccountPersonaSelect({ account, agents, onUpdated }: WaAccountPersonaSelectProps) {
  async function handleChange(personaId: string) {
    await fetch(`/api/wa/accounts/${account.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ default_persona_id: personaId || null }),
    });
    onUpdated();
  }

  return (
    <label className="flex items-center gap-2 text-sm">
      <span className="text-muted-fg">Default persona</span>
      <select
        defaultValue={account.default_persona_id ?? ""}
        onChange={(e) => handleChange(e.target.value)}
        className="rounded border border-input px-2 py-1 text-sm"
      >
        <option value="">Global / first agent</option>
        {agents.map((a) => (
          <option key={a.id} value={a.id}>
            {a.name}
          </option>
        ))}
      </select>
    </label>
  );
}
