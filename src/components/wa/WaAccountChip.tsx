"use client";

import Link from "next/link";
import type { WaAccount } from "@/schemas/wa";
import { WaStatusBadge } from "@/components/wa/WaStatusBadge";

type WaAccountChipProps = {
  accounts: WaAccount[];
  selectedId: string | null;
  onSelect: (id: string) => void;
};

function statusDot(status: WaAccount["session_status"]): string {
  if (status === "connected") return "bg-success";
  if (status === "connecting" || status === "qr_pending") return "bg-warning";
  return "bg-muted-fg";
}

export function WaAccountChip({ accounts, selectedId, onSelect }: WaAccountChipProps) {
  const selected = accounts.find((a) => a.id === selectedId);

  if (accounts.length === 0) {
    return (
      <div className="flex items-center justify-between gap-2 rounded-lg border border-dashed border-input px-3 py-2 text-sm">
        <span className="text-muted-fg">No WhatsApp linked</span>
        <Link href="/accounts" className="text-primary hover:underline">
          Connect
        </Link>
      </div>
    );
  }

  return (
    <div className="flex flex-wrap items-center gap-2 rounded-lg border border-border bg-surface px-2 py-1.5">
      <div className="flex flex-wrap items-center gap-1.5">
        {accounts.map((account) => {
          const active = account.id === selectedId;
          const label = account.display_name || account.phone || "Account";
          return (
            <button
              key={account.id}
              type="button"
              onClick={() => onSelect(account.id)}
              className={`flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium transition ${
                active
                  ? "bg-primary text-on-primary hover:bg-primary-hover"
                  : "text-muted-fg hover:bg-surface-2"
              }`}
            >
              <span
                className={`h-1.5 w-1.5 shrink-0 rounded-full ${statusDot(account.session_status)}`}
                aria-hidden
              />
              <span className="max-w-[120px] truncate">{label}</span>
            </button>
          );
        })}
      </div>
      {selected ? (
        <WaStatusBadge status={selected.session_status} />
      ) : null}
      <Link
        href="/accounts"
        className="ml-auto shrink-0 text-xs text-muted-fg hover:text-foreground"
      >
        Manage
      </Link>
    </div>
  );
}
