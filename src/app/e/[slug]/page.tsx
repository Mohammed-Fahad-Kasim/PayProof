import Link from "next/link";
import { LockKeyhole } from "lucide-react";
import { Logo } from "@/components/logo";
import { getPublicEventBySlug, isPublicEventClosed } from "@/lib/data";
import { RegistrationForm } from "@/components/registration/registration-form";
import { formatEventDeadline } from "@/lib/utils";

export const instant = false;

export default async function PublicRegistrationPage({ params }: PageProps<"/e/[slug]">) {
  const { slug } = await params;
  const event = await getPublicEventBySlug(slug);
  if (!event) {
    return <main className="public-registration-shell"><section className="registration-card registration-message"><header className="registration-brand-row"><Logo /></header><h1>Event not found</h1><p>This registration link may be incorrect or no longer available.</p><Link className="registration-home-link" href="/">Back to PayProof</Link></section></main>;
  }

  const closed = isPublicEventClosed(event.deadline);
  return (
    <main className="public-registration-shell">
      <section className="registration-card" aria-labelledby="event-title">
        <header className="registration-brand-row"><Logo /><span className="secure-registration"><LockKeyhole size={14} aria-hidden="true" /> Secure registration</span></header>
        <h1 className="registration-event-title" id="event-title">{event.name}</h1>
        <div className="registration-event-meta">
          <span>Pay to {event.payeeName}</span>
          <span className="registration-deadline">
            Closes {formatEventDeadline(event.deadline, true)}
          </span>
        </div>
        {closed ? <div className="registration-closed"><h2>Registrations closed</h2><p>The deadline for this event has passed. Check with the organiser for updates.</p></div> : <RegistrationForm event={event} />}
      </section>
    </main>
  );
}
