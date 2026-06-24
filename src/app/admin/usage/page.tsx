"use client";

import { useCallback, useEffect, useState } from "react";
import { LoadingSkeleton } from "@/components/LoadingSkeleton";
import { useToast } from "@/components/Toast";
import { formatUsd } from "@/lib/aiCost";
import type { UserUsageSummary } from "@/repositories/usageRepo";

type UsageWindow = "today" | "7d" | "30d";

type Report = {
  window: UsageWindow;
  total: number;
  total_cost_usd: number;
  users: UserUsageSummary[];
};

const WINDOWS: { id: UsageWindow; label: string }[] = [
  { id: "today", label: "Today" },
  { id: "7d", label: "7 days" },
  { id: "30d", label: "30 days" },
];

export default function AdminUsagePage() {
  const { showToast } = useToast();
  const [window, setWindow] = useState<UsageWindow>("7d");
  const [report, setReport] = useState<Report | null>(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/admin/usage?window=${window}`);
      if (!res.ok) throw new Error("Failed to load usage");
      const data = (await res.json()) as Report;
      setReport(data);
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Failed to load", "error");
    } finally {
      setLoading(false);
    }
  }, [window, showToast]);

  useEffect(() => {
    void load();
  }, [load]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-foreground">Usage</h1>
          <p className="mt-1 text-sm text-muted-fg">
            AI reply suggestions generated per user.
          </p>
        </div>
        <div className="flex gap-1 rounded-lg border border-border p-1">
          {WINDOWS.map((w) => (
            <button
              key={w.id}
              type="button"
              onClick={() => setWindow(w.id)}
              className={`rounded-md px-3 py-1 text-sm ${
                window === w.id
                  ? "bg-primary text-on-primary"
                  : "text-muted-fg hover:bg-surface-2"
              }`}
            >
              {w.label}
            </button>
          ))}
        </div>
      </div>

      {loading ? <LoadingSkeleton variant="table" rows={5} /> : null}

      {!loading && report ? (
        <>
          <p className="text-lg">
            <span className="font-semibold">{report.total}</span> suggestions in
            this period
            <span className="text-muted-fg">
              {" "}
              · {formatUsd(report.total_cost_usd)} estimated AI spend
            </span>
          </p>
          <div className="overflow-x-auto rounded-lg border border-border">
            <table className="w-full text-left text-sm">
              <thead className="bg-surface-2">
                <tr>
                  <th className="px-4 py-3 font-medium">User</th>
                  <th className="px-4 py-3 font-medium">Role</th>
                  <th className="px-4 py-3 font-medium">Suggestions</th>
                  <th className="px-4 py-3 font-medium">Est. cost</th>
                </tr>
              </thead>
              <tbody>
                {report.users.map((u) => (
                  <tr
                    key={u.user_id}
                    className="border-t border-border"
                  >
                    <td className="px-4 py-3">
                      {u.full_name ?? u.email ?? u.user_id.slice(0, 8)}
                    </td>
                    <td className="px-4 py-3">{u.role}</td>
                    <td className="px-4 py-3 font-medium">{u.total}</td>
                    <td className="px-4 py-3 tabular-nums">
                      {formatUsd(u.cost_usd)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      ) : null}
    </div>
  );
}
