import type { Metadata } from "next";
import Link from "next/link";
import { Plus } from "lucide-react";
import { EventCard } from "@/components/dashboard/event-card";
import { NeedsReviewCard } from "@/components/dashboard/needs-review-card";
import { StatCard } from "@/components/dashboard/stat-card";
import { getDashboardOverview } from "@/lib/data.server";

export const instant = false;

export const metadata: Metadata = {
  title: "Events · PayProof",
  description: "Registrations and payment checks across your club events.",
};

function formatRupees(paise: number) {
  return `₹${(paise / 100).toLocaleString("en-IN", { maximumFractionDigits: 2 })}`;
}

export default async function EventsPage() {
  const overview = await getDashboardOverview();
  const approvalRate = overview.stats.registrations === 0
    ? 0
    : Math.round((overview.stats.approved / overview.stats.registrations) * 100);

  return (
    <div className="events-page">
      <header className="events-page-header">
        <div>
          <h1>Events</h1>
          <p>Registrations and payment checks across your club events.</p>
        </div>
        <Link className="new-event-button" href="/dashboard/events/new"><Plus size={17} strokeWidth={2.4} aria-hidden="true" />New event</Link>
      </header>

      <section className="dashboard-stats-grid" aria-label="Club event statistics">
        <StatCard
          label="Registrations"
          value={overview.stats.registrations.toLocaleString("en-IN")}
          note={<><strong className="green-number">+{overview.stats.newThisWeek.toLocaleString("en-IN")}</strong> this week</>}
        />
        <StatCard
          label="Approved"
          value={overview.stats.approved.toLocaleString("en-IN")}
          note={`${approvalRate}% of registrations`}
        />
        <StatCard label="Flagged" value={overview.stats.flagged.toLocaleString("en-IN")} note="Needs your review" tone="amber" />
        <StatCard
          label="Collected"
          value={formatRupees(overview.stats.collectedPaise)}
          note={`Across ${overview.events.length} active events`}
        />
      </section>

      <section className="event-list" aria-label="Your events">
        {overview.events.map((item) => <EventCard item={item} key={item.event.id} />)}
      </section>

      <NeedsReviewCard items={overview.reviewItems} />
      <p className="dashboard-tip">Tip: flagged submissions are sorted first in the review queue, so a full event usually takes under 10 minutes to clear.</p>
    </div>
  );
}
