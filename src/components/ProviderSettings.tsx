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
      <div className="h-16 animate-pulse rounded-lg bg-surface-2" />
    ) : (
      <LoadingSkeleton variant="card" rows={1} />
    );
  }

  if (error) {
    return (
      <p className="rounded-lg border border-destructive/30 bg-destructive-bg px-4 py-3 text-sm text-destructive-fg">
        Could not load provider settings: {error}
      </p>
    );
  }

  if (compact && missing.length === 0) {
    return (
      <p className="rounded-lg border border-success/30 bg-success-bg px-4 py-3 text-sm text-success-fg">
        All LLM provider API keys are configured ({configured.length}/
        {providers.length}).
      </p>
    );
  }

  return (
    <section className="space-y-4 rounded-lg border border-border bg-surface p-5">
      <div>
        <h2
          className={
            compact ? "text-base font-semibold" : "text-lg font-semibold"
          }
        >
          LLM providers
        </h2>
        <p className="mt-1 text-sm text-muted-fg">
          {missing.length > 0
            ? `${missing.length} provider${missing.length === 1 ? "" : "s"} missing an API key`
            : "API keys detected for all supported providers"}
        </p>
      </div>

      <ul className="space-y-2">
        {providers.map((provider) => (
          <li
            key={provider.id}
            className="flex items-center justify-between rounded-md border border-border px-3 py-2 text-sm"
          >
            <div>
              <p className="font-medium">{provider.label}</p>
              <p className="font-mono text-xs text-muted-fg">{provider.envKey}</p>
            </div>
            <StatusBadge configured={provider.configured} />
          </li>
        ))}
      </ul>

      {missing.length > 0 ? (
        <div className="rounded-md border border-warning/30 bg-warning-bg px-4 py-3 text-sm text-warning-fg">
          <p className="font-medium">Missing API keys</p>
          <p className="mt-1 text-warning-fg">
            Add the variables above to{" "}
            <code className="rounded bg-warning/10 px-1">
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
        <p className="text-sm text-success">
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
          ? "bg-success-bg text-success-fg"
          : "bg-warning-bg text-warning-fg"
      }`}
    >
      {configured ? "Configured" : "Not set"}
    </span>
  );
}
