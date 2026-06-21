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
          <Link href="/signup" className="text-blue-600 hover:underline dark:text-blue-400">
            Create one
          </Link>
        </>
      }
    >
      <Suspense fallback={<p className="text-center text-sm text-zinc-500">Loading…</p>}>
        <LoginForm />
      </Suspense>
    </AuthCard>
  );
}
