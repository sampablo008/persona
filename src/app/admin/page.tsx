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
    return <p className="text-zinc-500">Could not load overview.</p>;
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
        <h1 className="text-2xl font-semibold">Overview</h1>
        <p className="mt-1 text-sm text-zinc-500">
          Platform health and recent activity.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        {cards.map((card) => (
          <Link
            key={card.label}
            href={card.href}
            className="rounded-xl border border-zinc-200 bg-white p-5 transition hover:border-zinc-400 dark:border-zinc-800 dark:bg-zinc-900"
          >
            <p className="text-sm text-zinc-500">{card.label}</p>
            <p className="mt-2 text-2xl font-semibold">{card.value}</p>
          </Link>
        ))}
      </div>

      <section className="space-y-3">
        <h2 className="text-lg font-medium">Recent activity</h2>
        {data.recentAudit.length === 0 ? (
          <p className="text-sm text-zinc-500">No recent events.</p>
        ) : (
          <ul className="divide-y divide-zinc-200 rounded-lg border border-zinc-200 dark:divide-zinc-800 dark:border-zinc-800">
            {data.recentAudit.map((row, i) => (
              <li key={i} className="flex justify-between px-4 py-2 text-sm">
                <span>{row.action.replace(/_/g, " ")}</span>
                <span className="text-zinc-500">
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
