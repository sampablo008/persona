"use client";

import { useState } from "react";
import { useToast } from "@/components/Toast";
import { WaAccountPersonaSelect } from "@/components/wa/WaAccountPersonaSelect";
import type { Agent } from "@/schemas/agent";
import type { WaAccount } from "@/schemas/wa";
import { WaStatusBadge } from "@/components/wa/WaStatusBadge";
import { ConnectQrModal } from "@/components/wa/ConnectQrModal";

type WaAccountListProps = {
  accounts: WaAccount[];
  agents: Agent[];
  onRefresh: () => Promise<void>;
};

export function WaAccountList({ accounts, agents, onRefresh }: WaAccountListProps) {
  const { showToast } = useToast();
  const [qrAccount, setQrAccount] = useState<WaAccount | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  async function handleDisconnect(account: WaAccount) {
    if (!confirm(`Disconnect ${account.display_name || "this account"}?`)) return;
    setBusyId(account.id);
    try {
      const res = await fetch(`/api/wa/accounts/${account.id}/disconnect`, { method: "POST" });
      if (!res.ok) {
        const data = (await res.json()) as { error?: string };
        throw new Error(data.error ?? "Disconnect failed");
      }
      showToast("Disconnected", "success");
      await onRefresh();
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Disconnect failed", "error");
    } finally {
      setBusyId(null);
    }
  }

  async function handleDelete(account: WaAccount) {
    if (
      !confirm(
        `Remove ${account.display_name || "this account"}? This deletes all synced chats for this number.`,
      )
    ) {
      return;
    }
    setBusyId(account.id);
    try {
      const res = await fetch(`/api/wa/accounts/${account.id}`, { method: "DELETE" });
      if (!res.ok) {
        const data = (await res.json()) as { error?: string };
        throw new Error(data.error ?? "Delete failed");
      }
      showToast("Account removed", "success");
      await onRefresh();
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Delete failed", "error");
    } finally {
      setBusyId(null);
    }
  }

  function openConnect(account: WaAccount) {
    setQrAccount(account);
  }

  return (
    <>
      <ul className="divide-y divide-zinc-200 rounded-lg border border-zinc-200 dark:divide-zinc-800 dark:border-zinc-800">
        {accounts.map((account) => {
          const label = account.display_name || account.phone || "WhatsApp account";
          const busy = busyId === account.id;

          return (
            <li
              key={account.id}
              className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-medium">{label}</span>
                  <WaStatusBadge status={account.session_status} />
                </div>
                {account.phone ? (
                  <p className="text-sm text-zinc-500">+{account.phone}</p>
                ) : null}
                {account.last_seen_at ? (
                  <p className="text-xs text-zinc-400">
                    Last seen {new Date(account.last_seen_at).toLocaleString()}
                  </p>
                ) : null}
                {agents.length > 0 ? (
                  <WaAccountPersonaSelect
                    account={account}
                    agents={agents}
                    onUpdated={() => void onRefresh()}
                  />
                ) : null}
              </div>

              <div className="flex flex-wrap gap-2">
                {account.session_status !== "connected" ? (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => openConnect(account)}
                    className="rounded-md bg-zinc-900 px-3 py-1.5 text-sm text-white disabled:opacity-50 dark:bg-zinc-100 dark:text-zinc-900"
                  >
                    {account.session_status === "qr_pending" ? "Show QR" : "Connect"}
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => handleDisconnect(account)}
                    className="rounded-md border border-zinc-300 px-3 py-1.5 text-sm disabled:opacity-50 dark:border-zinc-700"
                  >
                    Disconnect
                  </button>
                )}
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => handleDelete(account)}
                  className="rounded-md border border-red-200 px-3 py-1.5 text-sm text-red-600 disabled:opacity-50 dark:border-red-900 dark:text-red-400"
                >
                  Remove
                </button>
              </div>
            </li>
          );
        })}
      </ul>

      {qrAccount ? (
        <ConnectQrModal
          accountId={qrAccount.id}
          accountLabel={qrAccount.display_name || qrAccount.phone || "WhatsApp"}
          open={Boolean(qrAccount)}
          onClose={() => setQrAccount(null)}
          onConnected={async () => {
            setQrAccount(null);
            await onRefresh();
          }}
        />
      ) : null}
    </>
  );
}
