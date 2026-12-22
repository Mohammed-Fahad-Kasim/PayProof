import Link from "next/link";
import { Check, TriangleAlert } from "lucide-react";
import type { DashboardEvent } from "@/types/payproof";
import { formatEventDeadline } from "@/lib/utils";

function formatRupees(paise: number) {
  const rupees = paise / 100;
  return `₹${rupees.toLocaleString("en-IN", { maximumFractionDigits: 2 })}`;
}

type EventCardProps = {
  item: DashboardEvent;
  isPrimary?: boolean;
};

export function EventCard({ item, isPrimary = false }: EventCardProps) {
  const { event, feeUnit, registrations, approved, flagged, collectedPaise } = item;
  const approvedPercent = registrations === 0 ? 0 : Math.round((approved / registrations) * 100);
  const reviewHref = `/dashboard/${event.id}`;

  return (
    <article className="event-card">
      <div className="event-information">
        <div className="event-title-row">
          <Link className="event-title" href={reviewHref}>{event.name}</Link>
          {flagged > 0 ? (
            <span className="event-badge flag-badge"><TriangleAlert size={13} aria-hidden="true" />{flagged} flagged</span>
          ) : (
            <span className="event-badge clean-badge"><Check size={13} strokeWidth={2.8} aria-hidden="true" />All clean</span>
          )}
        </div>
        <p className="event-meta">
          {formatRupees(event.amountPaise)} {feeUnit}
          <span>Closes {formatEventDeadline(event.deadline)}</span>
          <span className="event-url">/e/{event.slug}</span>
        </p>
        <div className="event-progress" role="progressbar" aria-label={`${event.name} approved registrations`} aria-valuemin={0} aria-valuemax={registrations} aria-valuenow={approved}>
          <span style={{ width: `${approvedPercent}%` }} />
        </div>
      </div>
      <div className="event-actions">
        <div className="event-metric"><strong>{registrations}</strong><span>Registered</span></div>
        <div className="event-metric"><strong>{approved}</strong><span>Approved</span></div>
        <div className="event-metric collected"><strong>{formatRupees(collectedPaise)}</strong><span>Collected</span></div>
        <Link className={`event-review-button${isPrimary ? " primary" : ""}`} href={reviewHref}>Review</Link>
      </div>
    </article>
  );
}
