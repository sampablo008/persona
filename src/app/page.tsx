import Link from "next/link";
import { redirect } from "next/navigation";
import { Button } from "@/components/ui/Button";
import { Inbox, Sparkles } from "@/components/icons";
import { getViewerProfile, isAdmin } from "@/lib/viewerProfile";
import { agentService } from "@/services/agentService";

const FEATURES = [
  {
    icon: Sparkles,
    title: "Replies in your voice",
    body: "Personas capture tone, style, and language so AI suggestions sound like you — not a robot.",
  },
  {
    icon: Inbox,
    title: "One unified inbox",
    body: "Handle every WhatsApp conversation in a single, fast workspace with realtime updates.",
  },
  {
    icon: Sparkles,
    title: "Admin-controlled",
    body: "Admins configure personas and providers; operators just pick, tweak, and send.",
  },
] as const;

export default async function HomePage() {
  const profile = await getViewerProfile();

  if (profile) {
    redirect(isAdmin(profile) ? "/admin" : "/inbox");
  }

  const agents = await agentService.listAgents();

  return (
    <div className="flex flex-col gap-16 py-8 md:py-16">
      {/* Hero */}
      <section className="mx-auto max-w-3xl text-center">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-primary/10 px-3 py-1 text-xs font-medium text-primary">
          <Sparkles className="h-3.5 w-3.5" />
          AI-powered WhatsApp replies
        </span>
        <h1 className="mt-5 text-balance text-4xl font-bold tracking-tight text-foreground sm:text-5xl">
          Reply in your voice, at the speed of WhatsApp
        </h1>
        <p className="mx-auto mt-5 max-w-xl text-pretty text-lg text-muted-fg">
          Persona turns your WhatsApp inbox into an AI-assisted workspace. Admins craft
          the personas; operators handle conversations with on-brand reply suggestions.
        </p>
        <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
          <Link href="/login">
            <Button size="lg">Sign in</Button>
          </Link>
          <Link href="/signup">
            <Button size="lg" variant="secondary">
              Create account
            </Button>
          </Link>
        </div>
        {agents.length > 0 ? (
          <p className="mt-4 text-sm text-muted-fg">
            <span className="nums-tabular font-medium text-foreground">
              {agents.length}
            </span>{" "}
            persona{agents.length === 1 ? "" : "s"} ready to go.
          </p>
        ) : null}
      </section>

      {/* Features */}
      <section className="grid gap-4 sm:grid-cols-3">
        {FEATURES.map((f) => (
          <div
            key={f.title}
            className="rounded-md border border-border bg-surface p-6 shadow-sm"
          >
            <span className="flex h-10 w-10 items-center justify-center rounded-md bg-primary/10 text-primary">
              <f.icon className="h-5 w-5" />
            </span>
            <h2 className="mt-4 text-base font-semibold text-foreground">{f.title}</h2>
            <p className="mt-1.5 text-sm text-muted-fg">{f.body}</p>
          </div>
        ))}
      </section>
    </div>
  );
}
