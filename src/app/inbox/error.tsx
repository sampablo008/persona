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
    <div className="rounded-lg border border-red-200 bg-red-50 p-6 dark:border-red-900 dark:bg-red-950">
      <h2 className="font-medium text-red-900 dark:text-red-200">Inbox failed to load</h2>
      <p className="mt-2 text-sm text-red-800 dark:text-red-300">
        {error.message || "Something went wrong. Check Supabase auth and migrations."}
      </p>
      <div className="mt-4 flex flex-wrap gap-3">
        <button
          type="button"
          onClick={reset}
          className="rounded-md bg-red-900 px-3 py-1.5 text-sm text-white dark:bg-red-200 dark:text-red-950"
        >
          Try again
        </button>
        <Link href="/accounts" className="text-sm text-red-800 underline dark:text-red-300">
          WhatsApp accounts
        </Link>
      </div>
    </div>
  );
}
