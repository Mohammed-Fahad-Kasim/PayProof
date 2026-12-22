import type { Metadata } from "next";
import { createClient } from "@/lib/supabase/server";
import { SettingsForm } from "@/components/dashboard/settings-form";

export const instant = false;

export const metadata: Metadata = {
  title: "Settings · PayProof",
  description: "Manage your PayProof organiser profile.",
};

export default async function SettingsPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const meta = (user?.user_metadata ?? {}) as { full_name?: string; club_name?: string; name?: string };

  return (
    <div className="events-page">
      <header className="events-page-header">
        <div>
          <h1>Settings</h1>
          <p>Update the organiser name and club label shown in your dashboard.</p>
        </div>
      </header>
      <SettingsForm
        email={user?.email ?? ""}
        initialFullName={meta.full_name ?? meta.name ?? ""}
        initialClubName={meta.club_name ?? ""}
      />
    </div>
  );
}
