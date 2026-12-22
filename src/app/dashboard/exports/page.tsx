import type { Metadata } from "next";
import Link from "next/link";
import { Download } from "lucide-react";
import { getDashboardOverview } from "@/lib/data.server";
import { formatEventDeadline } from "@/lib/utils";

export const instant = false;

export const metadata: Metadata = {
  title: "Exports · PayProof",
  description: "Download approved participant CSV lists for your events.",
};

export default async function ExportsPage() {
  const overview = await getDashboardOverview();

  return (
    <div className="events-page">
      <header className="events-page-header">
        <div>
          <h1>Exports</h1>
          <p>Download approved participant lists as CSV files for check-in desks and club records.</p>
        </div>
      </header>

      {overview.events.length === 0 ? (
        <section className="needs-review-card" style={{ textAlign: "center", padding: "2.5rem 1.5rem" }}>
          <h2 style={{ marginBottom: "0.5rem" }}>No events to export yet</h2>
          <p style={{ marginBottom: "1.25rem", opacity: 0.75 }}>
            Create an event and approve registrations to download CSV exports.
          </p>
          <Link className="new-event-button" href="/dashboard/events/new" style={{ display: "inline-flex" }}>
            Create event
          </Link>
        </section>
      ) : (
        <section className="event-list" aria-label="Event CSV exports">
          {overview.events.map(({ event, approved, registrations }) => (
            <article className="event-card" key={event.id}>
              <div className="event-information">
                <div className="event-title-row">
                  <Link className="event-title" href={`/dashboard/${event.id}`}>
                    {event.name}
                  </Link>
                </div>
                <p className="event-meta">
                  <span>{approved} approved of {registrations} total</span>
                  <span>Closes {formatEventDeadline(event.deadline)}</span>
                </p>
              </div>
              <div className="event-actions">
                <a
                  className="review-export-button"
                  href={`/api/events/${event.id}/export`}
                  style={{ textDecoration: "none", display: "inline-flex", alignItems: "center", gap: "0.4rem" }}
                >
                  <Download size={15} aria-hidden="true" />
                  Export CSV
                </a>
              </div>
            </article>
          ))}
        </section>
      )}
    </div>
  );
}
