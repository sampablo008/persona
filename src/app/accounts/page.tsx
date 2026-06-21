"use client";

import Link from "next/link";
import { useState, useCallback, useEffect } from "react";
import { LoadingSkeleton } from "@/components/LoadingSkeleton";
import { useToast } from "@/components/Toast";
import { WaAccountList } from "@/components/wa/WaAccountList";
import { WaAccountChip } from "@/components/wa/WaAccountChip";
import { ConnectQrModal } from "@/components/wa/ConnectQrModal";
import { WaTosGate } from "@/components/wa/WaTosGate";
import { SystemStatusPanel } from "@/components/wa/SystemStatusPanel";
import { useWaAccounts } from "@/hooks/useWaAccounts";
import { useSelectedWaAccount } from "@/hooks/useSelectedWaAccount";
import { useViewerProfile } from "@/hooks/useViewerProfile";
import { MAX_WA_ACCOUNTS_PER_USER } from "@/lib/waConstants";
import type { Agent } from "@/schemas/agent";

export default function AccountsPage() {
  const { data: accounts, isLoading, error, refetch } = useWaAccounts();
  const { selectedId, selected, selectAccount } = useSelectedWaAccount(accounts);
  const { showToast } = useToast();
  const { isAdmin } = useViewerProfile();
  const [adding, setAdding] = useState(false);
  const [newAccountId, setNewAccountId] = useState<string | null>(null);
  const [displayName, setDisplayName] = useState("");
  const [agents, setAgents] = useState<Agent[]>([]);
  const [tosBlocked, setTosBlocked] = useState(true);

  useEffect(() => {
    if (error) showToast(error, "error");
  }, [error, showToast]);

  useEffect(() => {
    void fetch("/api/agents")
      .then((res) => (res.ok ? res.json() : { agents: [] }))
      .then((json: { agents: Agent[] }) => setAgents(json.agents ?? []));
  }, []);

  const atLimit = accounts.length >= MAX_WA_ACCOUNTS_PER_USER;
  const hasPending = accounts.some(
    (a) => a.session_status === "connecting" || a.session_status === "qr_pending",
  );
  const hasConnected = accounts.some((a) => a.session_status === "connected");

  const handleQrConnected = useCallback(async () => {
    setNewAccountId(null);
    await refetch();
    showToast("WhatsApp connected", "success");
  }, [refetch, showToast]);

  useEffect(() => {
    if (!hasPending) return;
    const interval = setInterval(() => void refetch(), 5000);
    return () => clearInterval(interval);
  }, [hasPending, refetch]);

  async function handleAddAccount(e: React.FormEvent) {
    e.preventDefault();
    if (atLimit) {
      showToast(`Maximum ${MAX_WA_ACCOUNTS_PER_USER} accounts allowed`, "error");
      return;
    }

    setAdding(true);
    try {
      const res = await fetch("/api/wa/accounts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          display_name: displayName.trim() || `WhatsApp ${accounts.length + 1}`,
        }),
      });
      const data = (await res.json()) as { id?: string; error?: string };
      if (!res.ok) throw new Error(data.error ?? "Failed to create account");

      setNewAccountId(data.id!);
      setDisplayName("");
      await refetch();
      showToast("Account created — scan QR to connect", "success");
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Failed to add account", "error");
    } finally {
      setAdding(false);
    }
  }

  const newAccount = accounts.find((a) => a.id === newAccountId);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1">
          <h1 className="text-2xl font-semibold">WhatsApp</h1>
          <p className="text-sm text-zinc-500">
            Connect a number, then open the inbox to chat with AI reply suggestions.
          </p>
        </div>
        {hasConnected ? (
          <Link
            href="/inbox"
            className="rounded-md bg-violet-600 px-4 py-2 text-sm font-medium text-white"
          >
            Open inbox
          </Link>
        ) : null}
      </div>

      {accounts.length > 0 ? (
        <WaAccountChip
          accounts={accounts}
          selectedId={selectedId}
          onSelect={selectAccount}
        />
      ) : null}

      {isAdmin ? (
        <section className="rounded-lg border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900">
          <h2 className="text-sm font-medium">System status</h2>
          <div className="mt-3">
            <SystemStatusPanel />
          </div>
        </section>
      ) : null}

      {selected?.session_status === "connected" ? (
        <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950 dark:text-emerald-300">
          <strong>{selected.display_name || selected.phone}</strong> is connected.{" "}
          <Link href="/inbox" className="underline">
            Open inbox →
          </Link>
        </div>
      ) : null}

      <WaTosGate onBlockedChange={setTosBlocked}>
        <section className="space-y-3 rounded-lg border border-zinc-200 p-4 dark:border-zinc-800">
          <h2 className="text-sm font-medium">Add account</h2>
          <form onSubmit={handleAddAccount} className="flex flex-wrap gap-3">
            <input
              type="text"
              placeholder="Label (e.g. Support line)"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              disabled={atLimit || adding || tosBlocked}
              className="min-w-[200px] flex-1 rounded-md border border-zinc-300 px-3 py-2 text-sm dark:border-zinc-700 dark:bg-zinc-950"
            />
            <button
              type="submit"
              disabled={atLimit || adding || tosBlocked}
              className="rounded-md bg-zinc-900 px-4 py-2 text-sm text-white disabled:opacity-50 dark:bg-zinc-100 dark:text-zinc-900"
            >
              {adding ? "Creating…" : "Add account"}
            </button>
          </form>
          {atLimit ? (
            <p className="text-xs text-zinc-500">
              Limit: {MAX_WA_ACCOUNTS_PER_USER} accounts per user.
            </p>
          ) : null}
        </section>
      </WaTosGate>

      <section className="space-y-3">
        <h2 className="text-sm font-medium">Your accounts</h2>
        {isLoading ? <LoadingSkeleton variant="table" rows={3} /> : null}
        {!isLoading && accounts.length === 0 ? (
          <p className="rounded-lg border border-dashed border-zinc-300 p-8 text-center text-sm text-zinc-500 dark:border-zinc-700">
            No accounts yet. Add one above and scan the QR code in WhatsApp → Linked devices.
          </p>
        ) : null}
        {!isLoading && accounts.length > 0 ? (
          <WaAccountList accounts={accounts} agents={agents} onRefresh={refetch} />
        ) : null}
      </section>

      {newAccount ? (
        <ConnectQrModal
          accountId={newAccount.id}
          accountLabel={newAccount.display_name || "New account"}
          open={Boolean(newAccountId)}
          onClose={() => setNewAccountId(null)}
          onConnected={handleQrConnected}
        />
      ) : null}
    </div>
  );
}
