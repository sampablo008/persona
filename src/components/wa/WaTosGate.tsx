"use client";

import { useEffect, useState } from "react";
import { WA_TOS_ACCEPTED_KEY } from "@/lib/waConstants";

type WaTosGateProps = {
  children: React.ReactNode;
  onBlockedChange?: (blocked: boolean) => void;
};

export function WaTosGate({ children, onBlockedChange }: WaTosGateProps) {
  const [accepted, setAccepted] = useState<boolean | null>(null);

  useEffect(() => {
    const stored = localStorage.getItem(WA_TOS_ACCEPTED_KEY) === "1";
    setAccepted(stored);
    onBlockedChange?.(!stored);
  }, [onBlockedChange]);

  function handleAccept() {
    localStorage.setItem(WA_TOS_ACCEPTED_KEY, "1");
    setAccepted(true);
    onBlockedChange?.(false);
  }

  if (accepted === null) {
    return <p className="text-sm text-zinc-500">Loading…</p>;
  }

  if (!accepted) {
    return (
      <div className="space-y-4 rounded-lg border border-amber-300 bg-amber-50 p-5 dark:border-amber-800 dark:bg-amber-950">
        <h2 className="text-lg font-medium text-amber-950 dark:text-amber-100">
          WhatsApp integration terms
        </h2>
        <ul className="list-inside list-disc space-y-2 text-sm text-amber-900 dark:text-amber-200">
          <li>
            This uses an unofficial WhatsApp API (Baileys). Meta may restrict or ban accounts that
            violate their terms.
          </li>
          <li>You are responsible for message content and compliance with local laws (GDPR, etc.).</li>
          <li>
            AI suggestions may be sent to third-party LLM providers. Enable PII redaction in AI
            settings when handling sensitive data.
          </li>
          <li>Keep send volume low; automated bulk messaging is not supported.</li>
        </ul>
        <button
          type="button"
          onClick={handleAccept}
          className="rounded-md bg-zinc-900 px-4 py-2 text-sm text-white dark:bg-zinc-100 dark:text-zinc-900"
        >
          I understand — continue
        </button>
      </div>
    );
  }

  return <>{children}</>;
}
