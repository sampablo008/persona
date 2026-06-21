"use client";

import type { WaAccount } from "@/schemas/wa";
import { WaStatusBadge } from "@/components/wa/WaStatusBadge";

type WaAccountSelectorProps = {
  accounts: WaAccount[];
  selectedId: string | null;
  onSelect: (id: string) => void;
  className?: string;
};

export function WaAccountSelector({
  accounts,
  selectedId,
  onSelect,
  className = "",
}: WaAccountSelectorProps) {
  if (accounts.length === 0) {
    return (
      <p className={`text-sm text-zinc-500 ${className}`}>No WhatsApp accounts linked.</p>
    );
  }

  return (
    <div className={`flex flex-wrap items-center gap-2 ${className}`}>
      <label htmlFor="wa-account-select" className="text-sm font-medium text-zinc-600 dark:text-zinc-400">
        Account
      </label>
      <select
        id="wa-account-select"
        value={selectedId ?? ""}
        onChange={(e) => onSelect(e.target.value)}
        className="rounded-md border border-zinc-300 bg-white px-3 py-1.5 text-sm dark:border-zinc-700 dark:bg-zinc-950"
      >
        {accounts.map((account) => (
          <option key={account.id} value={account.id}>
            {account.display_name || account.phone || account.id.slice(0, 8)}
          </option>
        ))}
      </select>
      {selectedId ? (
        <WaStatusBadge
          status={accounts.find((a) => a.id === selectedId)?.session_status ?? "disconnected"}
        />
      ) : null}
    </div>
  );
}
