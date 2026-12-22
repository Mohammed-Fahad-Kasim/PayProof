import type { ReactNode } from "react";
import { Sidebar } from "@/components/dashboard/sidebar";
import { getDashboardOverview } from "@/lib/data.server";
import { createClient } from "@/lib/supabase/server";
import { getInitials } from "@/lib/utils";

export const instant = false;

export default async function DashboardLayout({
  children,
  params,
}: {
  children: ReactNode;
  params: Promise<{ eventId?: string }>;
}) {
  const { eventId } = await params;
  const [overview, supabase] = await Promise.all([getDashboardOverview(), createClient()]);
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const mostFlaggedEvent = [...overview.events].sort((a, b) => b.flagged - a.flagged)[0];

  const meta = (user?.user_metadata ?? {}) as { full_name?: string; club_name?: string; name?: string };
  const email = user?.email ?? "";
  const displayName = meta.full_name?.trim() || meta.name?.trim() || email.split("@")[0] || "Organiser";
  const subtitle = meta.club_name?.trim() || email || "Organiser account";
  const organiser = {
    name: displayName,
    subtitle,
    initial: getInitials(displayName),
  };

  return (
    <div className="dashboard-shell">
      <Sidebar
        active={eventId ? "review" : "events"}
        reviewCount={overview.stats.flagged}
        reviewHref={mostFlaggedEvent ? `/dashboard/${mostFlaggedEvent.event.id}` : "/dashboard"}
        organiser={organiser}
      />
      <main className="dashboard-main">{children}</main>
    </div>
  );
}
