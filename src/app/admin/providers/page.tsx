import { ProviderSettings } from "@/components/ProviderSettings";

export default function AdminProvidersPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-foreground">LLM providers</h1>
        <p className="mt-1 text-sm text-muted-fg">
          API keys are read from the server environment. Personas use these
          providers for AI suggestions in WhatsApp.
        </p>
      </div>
      <ProviderSettings />
    </div>
  );
}
