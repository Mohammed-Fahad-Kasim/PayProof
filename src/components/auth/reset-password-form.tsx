"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { LoaderCircle } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

export function ResetPasswordForm() {
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);

    if (password.length < 6) {
      setError("Password must be at least 6 characters.");
      return;
    }
    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setBusy(true);
    try {
      const supabase = createClient();
      const { error: updateError } = await supabase.auth.updateUser({ password });
      if (updateError) {
        setError(updateError.message);
      } else {
        setSuccess(true);
        window.setTimeout(() => {
          router.push("/dashboard");
          router.refresh();
        }, 1200);
      }
    } catch {
      setError("Could not update password. Please request a new reset link.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="login-form-wrap">
      <header className="login-heading">
        <h2>Reset password</h2>
        <p>Choose a new password for your organiser account.</p>
      </header>

      {success ? (
        <p className="student-note" role="status">
          Password updated! Redirecting to your dashboard…
        </p>
      ) : (
        <form className="organiser-form" onSubmit={handleSubmit} noValidate>
          <div className="login-field">
            <label htmlFor="new-password">New password</label>
            <input
              id="new-password"
              type="password"
              autoComplete="new-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>
          <div className="login-field">
            <label htmlFor="confirm-password">Confirm password</label>
            <input
              id="confirm-password"
              type="password"
              autoComplete="new-password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
            />
          </div>
          {error && <p className="field-error" role="alert">{error}</p>}
          <button className="login-submit" type="submit" disabled={busy}>
            {busy ? (
              <>
                <LoaderCircle className="loading-icon" size={17} aria-hidden="true" />
                Updating…
              </>
            ) : (
              "Update password"
            )}
          </button>
        </form>
      )}

      <p className="signup-prompt">
        <Link href="/login">Back to log in</Link>
      </p>
    </div>
  );
}
