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
          className="text-sm text-zinc-500 hover:text-zinc-800 dark:hover:text-zinc-200"
        >
          ← Back to settings
        </a>
        <h1 className="mt-2 text-2xl font-semibold">AI defaults</h1>
        <p className="mt-1 text-sm text-zinc-500">
          Workspace defaults for suggestion generation and privacy.
        </p>
      </div>
      <AiSettingsForm />
    </div>
  );
}
