"use client";

import { LoadingSkeleton } from "@/components/LoadingSkeleton";
import { useProviderSettings } from "@/hooks/useProviderSettings";

type Props = {
  compact?: boolean;
};

export function ProviderSettings({ compact = false }: Props) {
  const { providers, missing, configured, isLoading, error } =
    useProviderSettings();

  if (isLoading) {
    return compact ? (
      <div className="h-16 animate-pulse rounded-lg bg-zinc-200 dark:bg-zinc-800" />
    ) : (
      <LoadingSkeleton variant="card" rows={1} />
    );
  }

  if (error) {
    return (
      <p className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-900 dark:bg-red-950 dark:text-red-300">
        Could not load provider settings: {error}
      </p>
    );
  }

  if (compact && missing.length === 0) {
    return (
      <p className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950 dark:text-emerald-200">
        All LLM provider API keys are configured ({configured.length}/
        {providers.length}).
      </p>
    );
  }

  return (
    <section className="space-y-4 rounded-lg border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-900">
      <div>
        <h2
          className={
            compact ? "text-base font-semibold" : "text-lg font-semibold"
          }
        >
          LLM providers
        </h2>
        <p className="mt-1 text-sm text-zinc-500">
          {missing.length > 0
            ? `${missing.length} provider${missing.length === 1 ? "" : "s"} missing an API key`
            : "API keys detected for all supported providers"}
        </p>
      </div>

      <ul className="space-y-2">
        {providers.map((provider) => (
          <li
            key={provider.id}
            className="flex items-center justify-between rounded-md border border-zinc-100 px-3 py-2 text-sm dark:border-zinc-800"
          >
            <div>
              <p className="font-medium">{provider.label}</p>
              <p className="font-mono text-xs text-zinc-500">{provider.envKey}</p>
            </div>
            <StatusBadge configured={provider.configured} />
          </li>
        ))}
      </ul>

      {missing.length > 0 ? (
        <div className="rounded-md border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900 dark:border-amber-900 dark:bg-amber-950 dark:text-amber-100">
          <p className="font-medium">Missing API keys</p>
          <p className="mt-1 text-amber-800 dark:text-amber-200">
            Add the variables above to{" "}
            <code className="rounded bg-amber-100 px-1 dark:bg-amber-900">
              .env.local
            </code>{" "}
            (local) or your host&apos;s environment settings (production), then
            restart the server. Agents using an unconfigured provider will fail
            at chat time.
          </p>
          <ul className="mt-2 list-inside list-disc">
            {missing.map((p) => (
              <li key={p.id}>
                {p.label} — <code>{p.envKey}</code>
              </li>
            ))}
          </ul>
        </div>
      ) : (
        <p className="text-sm text-emerald-700 dark:text-emerald-300">
          All providers ready. You can create agents with any provider.
        </p>
      )}
    </section>
  );
}

function StatusBadge({ configured }: { configured: boolean }) {
  return (
    <span
      className={`rounded-full px-2 py-0.5 text-xs font-medium ${
        configured
          ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-900 dark:text-emerald-200"
          : "bg-amber-100 text-amber-800 dark:bg-amber-900 dark:text-amber-200"
      }`}
    >
      {configured ? "Configured" : "Not set"}
    </span>
  );
}
