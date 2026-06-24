import Link from "next/link";

type AuthCardProps = {
  title: string;
  subtitle?: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
};

export function AuthCard({ title, subtitle, children, footer }: AuthCardProps) {
  return (
    <div className="mx-auto w-full max-w-md space-y-6">
      <div className="space-y-2 text-center">
        <Link href="/" className="text-sm font-semibold text-foreground">
          Persona
        </Link>
        <h1 className="text-2xl font-semibold">{title}</h1>
        {subtitle ? (
          <p className="text-sm text-muted-fg">{subtitle}</p>
        ) : null}
      </div>
      <div className="rounded-xl border border-border bg-surface p-6 shadow-sm">
        {children}
      </div>
      {footer ? <div className="text-center text-sm text-muted-fg">{footer}</div> : null}
    </div>
  );
}
