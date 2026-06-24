import Link from "next/link";
import { Suspense } from "react";
import { AuthCard } from "@/components/auth/AuthCard";
import { LoginForm } from "@/components/auth/LoginForm";

export default function LoginPage() {
  return (
    <AuthCard
      title="Sign in"
      subtitle="Access your agents and WhatsApp inbox"
      footer={
        <>
          No account?{" "}
          <Link href="/signup" className="text-primary hover:underline">
            Create one
          </Link>
        </>
      }
    >
      <Suspense fallback={<p className="text-center text-sm text-muted-fg">Loading…</p>}>
        <LoginForm />
      </Suspense>
    </AuthCard>
  );
}
