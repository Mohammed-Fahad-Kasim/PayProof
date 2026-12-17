import type { ReactNode } from "react";
import { Sidebar } from "@/components/dashboard/sidebar";
import { getDashboardOverview } from "@/lib/data.server";

export const instant = false;

export default async function DashboardLayout({ children, params }: { children: ReactNode; params: Promise<{ eventId?: string }> }) {
  const { eventId } = await params;
  const overview = await getDashboardOverview();
  const mostFlaggedEvent = [...overview.events].sort((a, b) => b.flagged - a.flagged)[0];

  return (
    <div className="dashboard-shell">
      <Sidebar
        active={eventId ? "review" : "events"}
        reviewCount={mostFlaggedEvent?.flagged ?? 0}
        reviewHref={mostFlaggedEvent ? `/dashboard/${mostFlaggedEvent.event.id}` : "/dashboard"}
      />
      <main className="dashboard-main">{children}</main>
    </div>
  );
}
