"use client";

import { useEffect, useState } from "react";

type HealthRow = {
  label: string;
  ok: boolean | null;
  detail?: string;
};

export function SystemStatusPanel() {
  const [rows, setRows] = useState<HealthRow[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      const results: HealthRow[] = [];

      async function check(name: string, path: string) {
        try {
          const res = await fetch(path);
          const data = (await res.json()) as {
            ok?: boolean;
            configured?: boolean;
            error?: string;
          };
          if (data.configured === false) {
            results.push({ label: name, ok: null, detail: "Not configured" });
            return;
          }
          results.push({
            label: name,
            ok: res.ok && data.ok !== false,
            detail: data.error,
          });
        } catch {
          results.push({ label: name, ok: false, detail: "Unreachable" });
        }
      }

      await Promise.all([
        check("Redis", "/api/health"),
        check("Supabase", "/api/health/supabase"),
        check("WA worker", "/api/health/wa-worker"),
      ]);

      setRows(results);
      setLoading(false);
    }
    void load();
  }, []);

  if (loading) {
    return <p className="text-sm text-zinc-500">Checking services…</p>;
  }

  return (
    <ul className="space-y-2 text-sm">
      {rows.map((row) => (
        <li key={row.label} className="flex items-center justify-between gap-4">
          <span className="text-zinc-700 dark:text-zinc-300">{row.label}</span>
          <span
            className={
              row.ok === null
                ? "text-zinc-500"
                : row.ok
                  ? "text-emerald-600 dark:text-emerald-400"
                  : "text-red-600 dark:text-red-400"
            }
          >
            {row.ok === null ? "—" : row.ok ? "OK" : "Error"}
            {row.detail && row.ok === false ? ` (${row.detail})` : ""}
          </span>
        </li>
      ))}
    </ul>
  );
}
