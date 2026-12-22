"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { LoaderCircle } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

type SettingsFormProps = {
  email: string;
  initialFullName: string;
  initialClubName: string;
};

export function SettingsForm({
  email,
  initialFullName,
  initialClubName,
}: SettingsFormProps) {
  const router = useRouter();
  const [fullName, setFullName] = useState(initialFullName);
  const [clubName, setClubName] = useState(initialClubName);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setMessage(null);
    setError(null);

    try {
      const supabase = createClient();
      const { error: updateError } = await supabase.auth.updateUser({
        data: {
          full_name: fullName.trim(),
          club_name: clubName.trim(),
        },
      });
      if (updateError) {
        setError(updateError.message);
      } else {
        setMessage("Profile saved.");
        router.refresh();
      }
    } catch {
      setError("Could not update profile. Please try again.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className="create-form-card" style={{ maxWidth: "560px" }}>
      <form className="create-event-fields" onSubmit={handleSubmit}>
        <div className="create-field">
          <label htmlFor="settings-email">Email</label>
          <input id="settings-email" value={email} disabled readOnly />
        </div>
        <div className="create-field">
          <label htmlFor="settings-name">Your name</label>
          <input
            id="settings-name"
            placeholder="e.g. Fahad Kasim"
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
          />
        </div>
        <div className="create-field">
          <label htmlFor="settings-club">Club / organisation name</label>
          <input
            id="settings-club"
            placeholder="e.g. ACM Student Chapter"
            value={clubName}
            onChange={(e) => setClubName(e.target.value)}
          />
        </div>
        {error && <p className="create-field-error" role="alert">{error}</p>}
        {message && <p className="create-field-help" role="status" style={{ color: "#15803d" }}>{message}</p>}
        <div className="create-event-actions">
          <button type="submit" className="create-submit-button" disabled={saving}>
            {saving ? (
              <>
                <LoaderCircle className="loading-icon" size={16} aria-hidden="true" />
                Saving…
              </>
            ) : (
              "Save profile"
            )}
          </button>
        </div>
      </form>
    </section>
  );
}
