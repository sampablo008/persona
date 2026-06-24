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
    <div className="space-y-4 rounded-lg border border-border p-4">
      <div>
        <h3 className="text-sm font-semibold text-foreground">
          Texting & reply style
        </h3>
        <p className="mt-1 text-xs text-muted-fg">
          Controls how the assistant writes in chat — presets below, plus
          custom habits (don&apos;t use X, use Y). Applied on every reply without
          a separate compile step.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        {STYLE_FIELD_GROUPS.map((group) => (
          <label key={group.key} className="block space-y-1">
            <span className="text-sm font-medium text-muted-fg">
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
            <span className="block text-xs text-muted-fg">
              {
                group.options.find((o) => o.value === value[group.key])
                  ?.description
              }
            </span>
          </label>
        ))}
      </div>

      <label className="block space-y-1">
        <span className="text-sm font-medium text-muted-fg">
          Texting habits & word rules
        </span>
        <p className="text-xs text-muted-fg">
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
          <span className="block text-xs text-muted-fg">
            {(value.textingHabits?.length ?? 0).toLocaleString()}/1,000 chars
          </span>
        )}
      </label>

      <label className="block space-y-1">
        <span className="text-sm font-medium text-muted-fg">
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
        <span className="text-sm font-medium text-muted-fg">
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
        <span className="text-sm font-medium text-muted-fg">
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
        <summary className="cursor-pointer font-medium text-muted-fg">
          Preview style block (injected into chat)
        </summary>
        <pre className="mt-2 max-h-40 overflow-auto whitespace-pre-wrap rounded-md bg-surface-2 p-3 text-xs text-muted-fg">
          {previewCommunicationStyle(value)}
        </pre>
      </details>
    </div>
  );
}

const inputClass =
  "w-full rounded-md border border-input bg-surface px-3 py-2 text-sm";
