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
    return <p className="text-sm text-muted-fg">Checking services…</p>;
  }

  return (
    <ul className="space-y-2 text-sm">
      {rows.map((row) => (
        <li key={row.label} className="flex items-center justify-between gap-4">
          <span className="text-muted-fg">{row.label}</span>
          <span
            className={
              row.ok === null
                ? "text-muted-fg"
                : row.ok
                  ? "text-success"
                  : "text-destructive"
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
