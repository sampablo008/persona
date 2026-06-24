import { redirect } from "next/navigation";
import { getViewerProfile, isAdmin } from "@/lib/viewerProfile";
import { AiSettingsForm } from "@/components/settings/AiSettingsForm";

export default async function AiSettingsPage() {
  const profile = await getViewerProfile();
  if (!profile) redirect("/login?next=/settings/ai");
  if (!isAdmin(profile)) redirect("/settings");

  return (
    <div className="space-y-6">
      <div>
        <a
          href="/settings"
          className="text-sm text-muted-fg hover:text-foreground"
        >
          ← Back to settings
        </a>
        <h1 className="mt-2 text-2xl font-semibold tracking-tight text-foreground">AI defaults</h1>
        <p className="mt-1 text-sm text-muted-fg">
          Workspace defaults for suggestion generation and privacy.
        </p>
      </div>
      <AiSettingsForm />
    </div>
  );
}
