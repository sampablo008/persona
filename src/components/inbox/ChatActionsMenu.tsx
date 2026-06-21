"use client";

import { useEffect, useRef, useState } from "react";

type ChatActionsMenuProps = {
  aiEnabled: boolean;
  archived: boolean;
  onAiToggle: (enabled: boolean) => void;
  onArchiveToggle: (archived: boolean) => void;
  onTestPersona: () => void;
};

export function ChatActionsMenu({
  aiEnabled,
  archived,
  onAiToggle,
  onArchiveToggle,
  onTestPersona,
}: ChatActionsMenuProps) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    function onDoc(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", onDoc);
    return () => document.removeEventListener("mousedown", onDoc);
  }, [open]);

  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        aria-label="Chat options"
        onClick={() => setOpen((v) => !v)}
        className="rounded-md border border-zinc-300 px-2 py-1 text-sm dark:border-zinc-700"
      >
        ⋯
      </button>
      {open ? (
        <div className="absolute right-0 z-30 mt-1 w-52 rounded-lg border border-zinc-200 bg-white py-1 shadow-lg dark:border-zinc-700 dark:bg-zinc-900">
          <label className="flex cursor-pointer items-center gap-2 px-3 py-2 text-sm hover:bg-zinc-50 dark:hover:bg-zinc-800">
            <input
              type="checkbox"
              checked={aiEnabled}
              onChange={(e) => onAiToggle(e.target.checked)}
              className="rounded"
            />
            AI suggestions
          </label>
          <button
            type="button"
            className="w-full px-3 py-2 text-left text-sm hover:bg-zinc-50 dark:hover:bg-zinc-800"
            onClick={() => {
              onTestPersona();
              setOpen(false);
            }}
          >
            Test persona
          </button>
          <div className="my-1 border-t border-zinc-100 dark:border-zinc-800" />
          <label className="flex cursor-pointer items-center gap-2 px-3 py-2 text-sm hover:bg-zinc-50 dark:hover:bg-zinc-800">
            <input
              type="checkbox"
              checked={archived}
              onChange={(e) => onArchiveToggle(e.target.checked)}
              className="rounded"
            />
            Archive chat
          </label>
        </div>
      ) : null}
    </div>
  );
}
