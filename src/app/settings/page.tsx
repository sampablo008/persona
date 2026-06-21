import Link from "next/link";
import { redirect } from "next/navigation";
import { getViewerProfile, isAdmin } from "@/lib/viewerProfile";

const userCards = [
  {
    href: "/settings/profile",
    title: "Profile",
    description: "Your name and account details.",
  },
  {
    href: "/settings/profile#default-persona",
    title: "Default persona",
    description: "Persona used when a chat is set to inherit default.",
  },
];

const adminCards = [
  ...userCards,
  {
    href: "/settings/ai",
    title: "AI defaults",
    description: "Default persona, PII redaction, and daily suggestion cap.",
  },
  {
    href: "/admin/providers",
    title: "LLM providers",
    description: "API keys for persona models (admin).",
  },
];

export default async function SettingsHubPage() {
  const profile = await getViewerProfile();
  if (!profile) redirect("/login?next=/settings");

  const cards = isAdmin(profile) ? adminCards : userCards;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">Settings</h1>
        <p className="mt-1 text-sm text-zinc-500">
          {isAdmin(profile)
            ? "Profile and AI preferences."
            : "Your account profile."}
        </p>
      </div>

      <ul className="grid gap-4 sm:grid-cols-2">
        {cards.map((card) => (
          <li key={card.href}>
            <Link
              href={card.href}
              className="block rounded-lg border border-zinc-200 bg-white p-5 transition hover:border-zinc-400 dark:border-zinc-800 dark:bg-zinc-900 dark:hover:border-zinc-600"
            >
              <h2 className="font-medium">{card.title}</h2>
              <p className="mt-1 text-sm text-zinc-500">{card.description}</p>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
