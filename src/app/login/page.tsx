import type { Metadata } from "next";
import { LoginBrandPanel } from "@/components/auth/login-brand-panel";
import { LoginForm } from "@/components/auth/login-form";

export const metadata: Metadata = {
  title: "Log in · PayProof",
  description: "Log in to your PayProof organiser account.",
};

export default function LoginPage() {
  return (
    <main className="login-layout">
      <LoginBrandPanel />
      <section className="login-form-panel" aria-label="Organiser login">
        <LoginForm />
      </section>
    </main>
  );
}
