"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { LoadingSkeleton } from "@/components/LoadingSkeleton";

type Overview = {
  personaCount: number;
  userCount: number;
  adminCount: number;
  suggestionsToday: number;
  recentAudit: { action: string; created_at: string }[];
};

export default function AdminOverviewPage() {
  const [data, setData] = useState<Overview | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    void fetch("/api/admin/overview")
      .then((res) => (res.ok ? res.json() : null))
      .then((json: Overview | null) => setData(json))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <LoadingSkeleton variant="table" rows={4} />;

  if (!data) {
    return <p className="text-muted-fg">Could not load overview.</p>;
  }

  const cards = [
    { label: "Personas", value: data.personaCount, href: "/admin/personas" },
    {
      label: "Users",
      value: `${data.userCount} (${data.adminCount} admin)`,
      href: "/admin/users",
    },
    {
      label: "Suggestions today",
      value: data.suggestionsToday,
      href: "/admin/usage",
    },
  ];

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-foreground">Overview</h1>
        <p className="mt-1 text-sm text-muted-fg">
          Platform health and recent activity.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        {cards.map((card) => (
          <Link
            key={card.label}
            href={card.href}
            className="rounded-xl border border-border bg-surface p-5 transition hover:border-border"
          >
            <p className="text-sm text-muted-fg">{card.label}</p>
            <p className="mt-2 text-2xl font-semibold">{card.value}</p>
          </Link>
        ))}
      </div>

      <section className="space-y-3">
        <h2 className="text-lg font-medium">Recent activity</h2>
        {data.recentAudit.length === 0 ? (
          <div className="rounded-md border border-dashed border-border bg-surface p-8 text-center">
            <p className="font-medium text-foreground">No recent events</p>
            <p className="mt-1 text-sm text-muted-fg">
              Admin actions will appear here as they happen.
            </p>
          </div>
        ) : (
          <ul className="divide-y divide-border rounded-lg border border-border">
            {data.recentAudit.map((row, i) => (
              <li key={i} className="flex justify-between px-4 py-2 text-sm">
                <span>{row.action.replace(/_/g, " ")}</span>
                <span className="text-muted-fg">
                  {new Date(row.created_at).toLocaleString()}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
