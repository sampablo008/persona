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
        <h1 className="text-2xl font-semibold tracking-tight text-foreground">Settings</h1>
        <p className="mt-1 text-sm text-muted-fg">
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
              className="block rounded-lg border border-border bg-surface p-5 transition hover:border-border"
            >
              <h2 className="font-medium">{card.title}</h2>
              <p className="mt-1 text-sm text-muted-fg">{card.description}</p>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
