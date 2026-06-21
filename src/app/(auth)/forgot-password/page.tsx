import { AuthCard } from "@/components/auth/AuthCard";
import { ForgotPasswordForm } from "@/components/auth/ForgotPasswordForm";

export default function ForgotPasswordPage() {
  return (
    <AuthCard title="Reset password" subtitle="We will email you a reset link">
      <ForgotPasswordForm />
    </AuthCard>
  );
}
