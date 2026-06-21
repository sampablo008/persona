"use client";

import {
  STYLE_FIELD_GROUPS,
  previewCommunicationStyle,
} from "@/lib/styleOptions";
import type { CommunicationStyle } from "@/schemas/style";

type Props = {
  value: CommunicationStyle;
  onChange: (style: CommunicationStyle) => void;
  disabled?: boolean;
};

export function CommunicationStyleFields({
  value,
  onChange,
  disabled,
}: Props) {
  function patch(partial: Partial<CommunicationStyle>) {
    onChange({ ...value, ...partial });
  }

  return (
    <div className="space-y-4 rounded-lg border border-zinc-200 p-4 dark:border-zinc-700">
      <div>
        <h3 className="text-sm font-semibold text-zinc-800 dark:text-zinc-200">
          Texting & reply style
        </h3>
        <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
          Controls how the assistant writes in chat — presets below, plus
          custom habits (don&apos;t use X, use Y). Applied on every reply without
          a separate compile step.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        {STYLE_FIELD_GROUPS.map((group) => (
          <label key={group.key} className="block space-y-1">
            <span className="text-sm font-medium text-zinc-700 dark:text-zinc-300">
              {group.label}
            </span>
            <select
              className={inputClass}
              disabled={disabled}
              value={value[group.key]}
              onChange={(e) =>
                patch({
                  [group.key]: e.target.value,
                } as Partial<CommunicationStyle>)
              }
            >
              {group.options.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
            <span className="block text-xs text-zinc-500 dark:text-zinc-400">
              {
                group.options.find((o) => o.value === value[group.key])
                  ?.description
              }
            </span>
          </label>
        ))}
      </div>

      <label className="block space-y-1">
        <span className="text-sm font-medium text-zinc-700 dark:text-zinc-300">
          Texting habits & word rules
        </span>
        <p className="text-xs text-zinc-500 dark:text-zinc-400">
          Substitution rules, punctuation, and habits — e.g. don&apos;t use X,
          use Y instead.
        </p>
        <textarea
          className={`${inputClass} min-h-28`}
          disabled={disabled}
          placeholder={`Don't use "Hello" — say "hey" or "hii"
Don't end messages with a period — use "…" when trailing off
Never say "As an AI" or corporate phrases
Keep replies to one short line unless they ask for detail`}
          value={value.textingHabits ?? ""}
          maxLength={1000}
          onChange={(e) =>
            patch({ textingHabits: e.target.value || undefined })
          }
        />
        {(value.textingHabits?.length ?? 0) > 0 && (
          <span className="block text-xs text-zinc-400">
            {(value.textingHabits?.length ?? 0).toLocaleString()}/1,000 chars
          </span>
        )}
      </label>

      <label className="block space-y-1">
        <span className="text-sm font-medium text-zinc-700 dark:text-zinc-300">
          Custom slang & dialect
        </span>
        <textarea
          className={`${inputClass} min-h-16`}
          disabled={disabled}
          placeholder='e.g. "ngl", "lowkey", mix English/Polish, softening with "…"'
          value={value.slangNotes ?? ""}
          maxLength={500}
          onChange={(e) =>
            patch({ slangNotes: e.target.value || undefined })
          }
        />
      </label>

      <label className="block space-y-1">
        <span className="text-sm font-medium text-zinc-700 dark:text-zinc-300">
          Phrases to use
        </span>
        <textarea
          className={`${inputClass} min-h-16`}
          disabled={disabled}
          placeholder='One per line or comma-separated, e.g. "I really enjoy talking with you…", "We can grow together"'
          value={value.preferredPhrases ?? ""}
          maxLength={500}
          onChange={(e) =>
            patch({ preferredPhrases: e.target.value || undefined })
          }
        />
      </label>

      <label className="block space-y-1">
        <span className="text-sm font-medium text-zinc-700 dark:text-zinc-300">
          Phrases to avoid
        </span>
        <textarea
          className={`${inputClass} min-h-16`}
          disabled={disabled}
          placeholder='e.g. "As an AI language model", corporate jargon, overly formal openings'
          value={value.avoidPhrases ?? ""}
          maxLength={500}
          onChange={(e) =>
            patch({ avoidPhrases: e.target.value || undefined })
          }
        />
      </label>

      <details className="text-sm">
        <summary className="cursor-pointer font-medium text-zinc-600 dark:text-zinc-400">
          Preview style block (injected into chat)
        </summary>
        <pre className="mt-2 max-h-40 overflow-auto whitespace-pre-wrap rounded-md bg-zinc-50 p-3 text-xs text-zinc-600 dark:bg-zinc-800 dark:text-zinc-400">
          {previewCommunicationStyle(value)}
        </pre>
      </details>
    </div>
  );
}

const inputClass =
  "w-full rounded-md border border-zinc-300 bg-white px-3 py-2 text-sm dark:border-zinc-700 dark:bg-zinc-900";
