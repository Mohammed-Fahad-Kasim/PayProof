"use client";

import { useState, type FormEvent, type ChangeEvent, type MouseEvent } from "react";
import { useRouter } from "next/navigation";
import { LoaderCircle } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

type FieldErrors = { email?: string; password?: string };
type LoginMethod = "email" | "google" | "reset" | null;
type AuthMode = "signin" | "signup";

const isEmail = (value: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);

function GoogleMark() {
  return (
    <svg className="google-mark" viewBox="0 0 48 48" role="img" aria-label="Google">
      <path fill="#4285F4" d="M43.6 24.5c0-1.4-.1-2.8-.4-4.1H24v7.8h11c-.5 2.5-2 4.6-4.2 6v5h6.8c4-3.7 6-9 6-14.7Z" />
      <path fill="#34A853" d="M24 44c5.5 0 10.1-1.8 13.5-4.8l-6.8-5c-1.9 1.3-4.1 2.1-6.7 2.1-5.2 0-9.6-3.5-11.2-8.2H5.8v5.2A20 20 0 0 0 24 44Z" />
      <path fill="#FBBC05" d="M12.8 28.1a12 12 0 0 1 0-8.2v-5.2H5.8a20 20 0 0 0 0 18.6l7-5.2Z" />
      <path fill="#EA4335" d="M24 11.7c3 0 5.7 1 7.8 3.1l5.9-5.9C34.1 5.7 29.5 4 24 4A20 20 0 0 0 5.8 14.7l7 5.2c1.6-4.7 6-8.2 11.2-8.2Z" />
    </svg>
  );
}

export function LoginForm() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [errors, setErrors] = useState<FieldErrors>({});
  const [loadingMethod, setLoadingMethod] = useState<LoginMethod>(null);
  const [mode, setMode] = useState<AuthMode>("signin");
  const [notice, setNotice] = useState<string | null>(null);

  const isLoading = loadingMethod !== null;

  function handleEmailChange(event: ChangeEvent<HTMLInputElement>) {
    setEmail(event.target.value);
    setErrors((current) => ({ ...current, email: undefined }));
    setNotice(null);
  }

  function handlePasswordChange(event: ChangeEvent<HTMLInputElement>) {
    setPassword(event.target.value);
    setErrors((current) => ({ ...current, password: undefined }));
    setNotice(null);
  }

  function handleToggleMode(event: MouseEvent<HTMLAnchorElement>) {
    event.preventDefault();
    if (isLoading) return;
    setMode((current) => (current === "signin" ? "signup" : "signin"));
    setErrors({});
    setNotice(null);
  }

  async function handleForgotPassword(event: MouseEvent<HTMLAnchorElement>) {
    event.preventDefault();
    if (isLoading) return;
    setNotice(null);

    if (!isEmail(email.trim())) {
      setErrors({ email: "Enter your account email first to receive a reset link." });
      return;
    }

    setErrors({});
    setLoadingMethod("reset");
    try {
      const supabase = createClient();
      const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
        redirectTo: `${window.location.origin}/auth/reset-password`,
      });
      if (error) {
        setErrors({ email: error.message });
      } else {
        setNotice("Password reset link sent. Check your email inbox.");
      }
    } catch {
      setErrors({ email: "Could not send password reset email right now." });
    } finally {
      setLoadingMethod(null);
    }
  }

  async function handleEmailAuth() {
    setLoadingMethod("email");
    setNotice(null);
    const supabase = createClient();

    try {
      if (mode === "signin") {
        const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });

        if (error) {
          setErrors({ password: error.message });
          setLoadingMethod(null);
          return;
        }

        router.push("/dashboard");
        router.refresh();
      } else {
        const { data, error } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: { emailRedirectTo: `${window.location.origin}/auth/callback` },
        });

        if (error) {
          setErrors({ password: error.message });
          setLoadingMethod(null);
          return;
        }

        if (data.session) {
          router.push("/dashboard");
          router.refresh();
          return;
        }

        setNotice("Check your email to confirm your organiser account.");
        setLoadingMethod(null);
      }
    } catch {
      setErrors({ password: "Unable to authenticate right now. Please try again." });
      setLoadingMethod(null);
    }
  }

  async function handleGoogleAuth() {
    setLoadingMethod("google");
    setErrors({});
    setNotice(null);
    const supabase = createClient();

    try {
      const { error } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: { redirectTo: `${window.location.origin}/auth/callback` },
      });

      if (error) {
        setErrors({ password: error.message });
        setLoadingMethod(null);
      }
    } catch {
      setErrors({ password: "Unable to start Google sign-in. Please try again." });
      setLoadingMethod(null);
    }
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const nextErrors: FieldErrors = {};

    if (!isEmail(email.trim())) nextErrors.email = "Enter a valid email address.";
    if (!password.trim()) nextErrors.password = "Enter your password.";

    setErrors(nextErrors);
    if (Object.keys(nextErrors).length === 0) void handleEmailAuth();
  }

  return (
    <div className="login-form-wrap">
      <header className="login-heading">
        <h2>{mode === "signin" ? "Welcome back" : "Create account"}</h2>
        <p>{mode === "signin" ? "Log in to your organiser account." : "Sign up for your organiser account."}</p>
      </header>

      <form className="organiser-form" onSubmit={handleSubmit} noValidate>
        <div className="login-field">
          <label htmlFor="email">Email</label>
          <input
            id="email"
            name="email"
            type="email"
            autoComplete="email"
            placeholder="you@college.edu"
            value={email}
            onChange={handleEmailChange}
            aria-invalid={Boolean(errors.email)}
            aria-describedby={errors.email ? "email-error" : undefined}
            className={errors.email ? "input-error" : ""}
          />
          {errors.email && <p className="field-error" id="email-error" role="alert">{errors.email}</p>}
        </div>

        <div className="login-field">
          <div className="password-label-row">
            <label htmlFor="password">Password</label>
            {mode === "signin" && (
              <a href="#forgot-password" onClick={(e) => void handleForgotPassword(e)}>
                {loadingMethod === "reset" ? "Sending…" : "Forgot password?"}
              </a>
            )}
          </div>
          <input
            id="password"
            name="password"
            type="password"
            autoComplete={mode === "signin" ? "current-password" : "new-password"}
            placeholder="Enter your password"
            value={password}
            onChange={handlePasswordChange}
            aria-invalid={Boolean(errors.password)}
            aria-describedby={errors.password ? "password-error" : undefined}
            className={errors.password ? "input-error" : ""}
          />
          {errors.password && <p className="field-error" id="password-error" role="alert">{errors.password}</p>}
        </div>

        <button className="login-submit" type="submit" disabled={isLoading}>
          {loadingMethod === "email" ? (
            <>
              <LoaderCircle className="loading-icon" size={17} aria-hidden="true" />
              {mode === "signin" ? "Logging in…" : "Creating account…"}
            </>
          ) : mode === "signin" ? (
            "Log in"
          ) : (
            "Create account"
          )}
        </button>
      </form>

      {notice && <p className="student-note" role="status">{notice}</p>}

      <div className="login-divider" aria-label="or"><span /> <span className="divider-label">or</span> <span /></div>

      <button className="google-button" type="button" disabled={isLoading} onClick={() => void handleGoogleAuth()}>
        {loadingMethod === "google" ? <><LoaderCircle className="loading-icon" size={17} aria-hidden="true" />Connecting…</> : <><GoogleMark />Continue with Google</>}
      </button>

      <p className="signup-prompt">
        {mode === "signin" ? (
          <>New to PayProof? <a href="#create-account" onClick={handleToggleMode}>Create an organiser account</a></>
        ) : (
          <>Already have an organiser account? <a href="#login" onClick={handleToggleMode}>Log in</a></>
        )}
      </p>
      <p className="student-note">Students registering for an event don&apos;t need an account.</p>
    </div>
  );
}
