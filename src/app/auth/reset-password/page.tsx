import type { Metadata } from "next";
import { LoginBrandPanel } from "@/components/auth/login-brand-panel";
import { ResetPasswordForm } from "@/components/auth/reset-password-form";

export const metadata: Metadata = {
  title: "Reset password · PayProof",
  description: "Set a new password for your PayProof organiser account.",
};

export default function ResetPasswordPage() {
  return (
    <main className="login-layout">
      <LoginBrandPanel />
      <section className="login-form-panel" aria-label="Reset password">
        <ResetPasswordForm />
      </section>
    </main>
  );
}
