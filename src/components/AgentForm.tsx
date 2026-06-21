"use client";

import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { CommunicationStyleFields } from "@/components/CommunicationStyleFields";
import { DocUploadButton } from "@/components/DocUploadButton";
import { useToast } from "@/components/Toast";
import { useProviderSettings } from "@/hooks/useProviderSettings";
import {
  DEFAULT_MODELS,
  PROVIDER_ENV_KEYS,
  PROVIDER_LABELS,
} from "@/lib/providerConstants";
import {
  GOAL_RAW_MAX_CHARS,
  PERSONA_RAW_MAX_CHARS,
} from "@/lib/personaConstants";
import {
  CreateAgentSchema,
  type Agent,
  type CreateAgentInput,
} from "@/schemas/agent";
import { DEFAULT_COMMUNICATION_STYLE } from "@/schemas/style";
import { ToolEnum, type AgentTool, type Provider } from "@/schemas/enums";
const PROVIDER_MODELS: Record<Provider, string[]> = {
  openrouter: [
    "openai/gpt-4o-mini",
    "openai/gpt-4o",
    "anthropic/claude-sonnet-4",
    "anthropic/claude-3.5-haiku",
    "google/gemini-2.5-flash",
    "google/gemini-2.5-pro",
  ],
};

const TOOL_OPTIONS = ToolEnum.options;

type Props = {
  mode: "create" | "edit";
  initial?: Agent;
};

const defaultValues: CreateAgentInput = {
  name: "",
  personaRaw: "",
  goal: "",
  provider: "openrouter",
  model: DEFAULT_MODELS.openrouter,
  temperature: 0.7,
  tools: [],
  greeting: "Hi! How can I help you today?",
  communicationStyle: DEFAULT_COMMUNICATION_STYLE,
};

export function AgentForm({ mode, initial }: Props) {
  const router = useRouter();
  const { showToast } = useToast();
  const { providers: providerStatus, isLoading: providersLoading } =
    useProviderSettings();
  const [form, setForm] = useState<CreateAgentInput>(
    initial
      ? {
          name: initial.name,
          personaRaw: initial.personaRaw,
          goal: initial.goal,
          provider: initial.provider,
          model: initial.model,
          temperature: initial.temperature,
          tools: initial.tools,
          greeting: initial.greeting,
          communicationStyle: initial.communicationStyle,
        }
      : defaultValues,
  );
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const models = useMemo(
    () => PROVIDER_MODELS[form.provider],
    [form.provider],
  );

  const selectedProviderConfigured = providerStatus.find(
    (p) => p.id === form.provider,
  )?.configured;

  function updateField<K extends keyof CreateAgentInput>(
    key: K,
    value: CreateAgentInput[K],
  ) {
    setForm((prev) => ({ ...prev, [key]: value }));
  }

  function toggleTool(tool: AgentTool) {
    setForm((prev) => ({
      ...prev,
      tools: prev.tools.includes(tool)
        ? prev.tools.filter((t) => t !== tool)
        : [...prev.tools, tool],
    }));
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    const parsed = CreateAgentSchema.safeParse(form);
    if (!parsed.success) {
      const message = parsed.error.issues[0]?.message ?? "Invalid form";
      setError(message);
      showToast(message, "error");
      return;
    }

    setIsSubmitting(true);
    try {
      const url =
        mode === "create" ? "/api/agents" : `/api/agents/${initial!.id}`;
      const method = mode === "create" ? "POST" : "PATCH";
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(parsed.data),
      });
      if (!res.ok) {
        const json = (await res.json()) as { error?: string };
        throw new Error(json.error ?? "Failed to save agent");
      }
      const json = (await res.json()) as { agent: Agent };
      showToast(
        mode === "create" ? "Agent created" : "Agent updated",
        "success",
      );
      router.push(`/admin/personas/${json.agent.id}`);
      router.refresh();
    } catch (err) {
      const message = err instanceof Error ? err.message : "Failed to save";
      setError(message);
      showToast(message, "error");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="space-y-6">
      {error ? (
        <p className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700 dark:bg-red-950 dark:text-red-300">
          {error}
        </p>
      ) : null}

      <Field label="Name">
        <input
          className={inputClass}
          value={form.name}
          onChange={(e) => updateField("name", e.target.value)}
          required
        />
      </Field>

      <Field
        label={`Persona document (${form.personaRaw.length.toLocaleString()}/${PERSONA_RAW_MAX_CHARS.toLocaleString()} chars)`}
      >
        <div className="space-y-2">
          <DocUploadButton
            maxLength={PERSONA_RAW_MAX_CHARS}
            disabled={isSubmitting}
            onText={(text) => updateField("personaRaw", text)}
          />
          <p className="text-xs text-zinc-500 dark:text-zinc-400">
            Full document stored here. On save, a compact core + searchable
            chunks are generated for low-cost chat.
          </p>
          <textarea
            className={`${inputClass} min-h-32`}
            value={form.personaRaw}
            maxLength={PERSONA_RAW_MAX_CHARS}
            onChange={(e) => updateField("personaRaw", e.target.value)}
            required
          />
        </div>
      </Field>

      {mode === "edit" && initial?.personaCore ? (
        <details className="rounded-md border border-zinc-200 p-3 text-sm dark:border-zinc-700">
          <summary className="cursor-pointer font-medium text-zinc-700 dark:text-zinc-300">
            Compiled persona core ({initial.personaCore.length.toLocaleString()}{" "}
            chars — used in chat)
          </summary>
          <pre className="mt-2 max-h-48 overflow-auto whitespace-pre-wrap text-xs text-zinc-600 dark:text-zinc-400">
            {initial.personaCore}
          </pre>
        </details>
      ) : null}

      <Field
        label={`Goal document (${form.goal.length.toLocaleString()}/${GOAL_RAW_MAX_CHARS.toLocaleString()} chars)`}
      >
        <div className="space-y-2">
          <DocUploadButton
            maxLength={GOAL_RAW_MAX_CHARS}
            disabled={isSubmitting}
            onText={(text) => updateField("goal", text)}
          />
          <textarea
            className={`${inputClass} min-h-24`}
            value={form.goal}
            maxLength={GOAL_RAW_MAX_CHARS}
            onChange={(e) => updateField("goal", e.target.value)}
            required
          />
        </div>
      </Field>

      {mode === "edit" && initial?.goalCore ? (
        <details className="rounded-md border border-zinc-200 p-3 text-sm dark:border-zinc-700">
          <summary className="cursor-pointer font-medium text-zinc-700 dark:text-zinc-300">
            Compiled goal core ({initial.goalCore.length.toLocaleString()} chars
            — used in chat)
          </summary>
          <pre className="mt-2 max-h-36 overflow-auto whitespace-pre-wrap text-xs text-zinc-600 dark:text-zinc-400">
            {initial.goalCore}
          </pre>
        </details>
      ) : null}

      <CommunicationStyleFields
        value={form.communicationStyle}
        disabled={isSubmitting}
        onChange={(communicationStyle) =>
          updateField("communicationStyle", communicationStyle)
        }
      />

      <Field label="Provider">
        <select
          className={inputClass}
          value={form.provider}
          onChange={(e) => {
            const provider = e.target.value as Provider;
            updateField("provider", provider);
            updateField("model", DEFAULT_MODELS[provider]);
          }}
        >
          <option value="openrouter">OpenRouter</option>
        </select>
        {!providersLoading && selectedProviderConfigured === false ? (
          <p className="mt-2 rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-900 dark:border-amber-900 dark:bg-amber-950 dark:text-amber-100">
            <code>{PROVIDER_ENV_KEYS[form.provider]}</code> is not set. Add it in{" "}
            <a href="/admin/providers" className="underline">
              Settings
            </a>{" "}
            before using {PROVIDER_LABELS[form.provider]} for this agent.
          </p>
        ) : null}
      </Field>

      <Field label="Model">
        <select
          className={inputClass}
          value={form.model}
          onChange={(e) => updateField("model", e.target.value)}
        >
          {models.map((model) => (
            <option key={model} value={model}>
              {model}
            </option>
          ))}
        </select>
      </Field>

      <Field label={`Temperature (${form.temperature})`}>
        <input
          type="range"
          min={0}
          max={2}
          step={0.1}
          value={form.temperature}
          onChange={(e) =>
            updateField("temperature", Number(e.target.value))
          }
          className="w-full"
        />
      </Field>

      <Field label="Tools">
        <div className="space-y-2">
          {TOOL_OPTIONS.map((tool) => (
            <label key={tool} className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={form.tools.includes(tool)}
                onChange={() => toggleTool(tool)}
              />
              {tool}
            </label>
          ))}
        </div>
      </Field>

      <Field label="Greeting">
        <input
          className={inputClass}
          value={form.greeting}
          onChange={(e) => updateField("greeting", e.target.value)}
          required
        />
      </Field>

      <button
        type="submit"
        disabled={isSubmitting}
        className="rounded-md bg-zinc-900 px-4 py-2 text-sm font-medium text-white hover:bg-zinc-700 disabled:opacity-50 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-300"
      >
        {isSubmitting ? "Saving..." : mode === "create" ? "Create persona" : "Save changes"}
      </button>
    </form>
  );
}

function Field({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <label className="block space-y-1">
      <span className="text-sm font-medium text-zinc-700 dark:text-zinc-300">
        {label}
      </span>
      {children}
    </label>
  );
}

const inputClass =
  "w-full rounded-md border border-zinc-300 bg-white px-3 py-2 text-sm dark:border-zinc-700 dark:bg-zinc-900";
