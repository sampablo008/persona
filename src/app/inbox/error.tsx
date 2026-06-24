"use client";

import { useEffect } from "react";
import Link from "next/link";

export default function InboxError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="rounded-lg border border-destructive/30 bg-destructive-bg p-6">
      <h2 className="font-medium text-destructive-fg">Inbox failed to load</h2>
      <p className="mt-2 text-sm text-destructive-fg">
        {error.message || "Something went wrong. Check Supabase auth and migrations."}
      </p>
      <div className="mt-4 flex flex-wrap gap-3">
        <button
          type="button"
          onClick={reset}
          className="rounded-md bg-destructive px-3 py-1.5 text-sm text-white"
        >
          Try again
        </button>
        <Link href="/accounts" className="text-sm text-destructive-fg underline">
          WhatsApp accounts
        </Link>
      </div>
    </div>
  );
}
