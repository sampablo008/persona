import { AgentForm } from "@/components/AgentForm";

export default function AdminNewPersonaPage() {
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold">New persona</h1>
      <AgentForm mode="create" />
    </div>
  );
}
