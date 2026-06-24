"use client";

import { useRef, useState } from "react";
import { useToast } from "@/components/Toast";
import { ACCEPT_DOC_TYPES, parseDocument } from "@/lib/parseDocument";

type Props = {
  onText: (text: string) => void;
  maxLength: number;
  disabled?: boolean;
};

export function DocUploadButton({ onText, maxLength, disabled }: Props) {
  const { showToast } = useToast();
  const inputRef = useRef<HTMLInputElement>(null);
  const [isParsing, setIsParsing] = useState(false);

  async function handleChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    setIsParsing(true);
    try {
      let text = await parseDocument(file);
      if (text.length > maxLength) {
        text = text.slice(0, maxLength);
        showToast(
          `Loaded ${file.name} — trimmed to ${maxLength.toLocaleString()} characters`,
          "info",
        );
      } else {
        showToast(`Loaded ${file.name}`, "success");
      }
      onText(text);
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : "Could not read file",
        "error",
      );
    } finally {
      setIsParsing(false);
    }
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      <input
        ref={inputRef}
        type="file"
        accept={ACCEPT_DOC_TYPES}
        className="sr-only"
        disabled={disabled || isParsing}
        onChange={handleChange}
      />
      <button
        type="button"
        disabled={disabled || isParsing}
        onClick={() => inputRef.current?.click()}
        className="rounded-md border border-input bg-surface-2 px-3 py-1.5 text-xs font-medium text-muted-fg hover:bg-surface-2 disabled:opacity-50"
      >
        {isParsing ? "Reading file…" : "Upload document"}
      </button>
      <span className="text-xs text-muted-fg">
        .md, .txt, or .pdf — replaces field content
      </span>
    </div>
  );
}
