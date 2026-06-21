import Link from "next/link";
import { redirect } from "next/navigation";
import { getViewerProfile, isAdmin } from "@/lib/viewerProfile";
import { agentService } from "@/services/agentService";

export default async function HomePage() {
  const profile = await getViewerProfile();

  if (profile) {
    redirect(isAdmin(profile) ? "/admin" : "/inbox");
  }

  const agents = await agentService.listAgents();

  return (
    <div className="space-y-8">
      <div className="space-y-2">
        <h1 className="text-3xl font-semibold">Persona for WhatsApp</h1>
        <p className="text-zinc-600 dark:text-zinc-400">
          Reply in your voice with AI suggestions. Admins configure personas; operators
          handle conversations in the inbox.
        </p>
      </div>

      <div className="flex flex-wrap gap-3">
        <Link
          href="/login"
          className="rounded-md bg-zinc-900 px-4 py-2 text-sm text-white dark:bg-zinc-100 dark:text-zinc-900"
        >
          Sign in
        </Link>
        <Link
          href="/signup"
          className="rounded-md border border-zinc-300 px-4 py-2 text-sm dark:border-zinc-700"
        >
          Create account
        </Link>
      </div>

      {agents.length > 0 ? (
        <p className="text-sm text-zinc-500">
          {agents.length} persona{agents.length === 1 ? "" : "s"} configured.
        </p>
      ) : null}
    </div>
  );
}
