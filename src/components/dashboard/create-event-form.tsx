"use client";

import { useState, type ChangeEvent, type FormEvent } from "react";
import Link from "next/link";
import { CircleCheck, Copy, LoaderCircle } from "lucide-react";
import { SharePreviewCard } from "@/components/dashboard/share-preview-card";
import { createEvent, type CreateEventInput } from "@/lib/data";
import type { Event } from "@/types/payproof";

type EventFields = {
  name: string;
  fee: string;
  deadline: string;
  upiId: string;
  payeeName: string;
  slug: string;
};

type EventFieldErrors = Partial<Record<keyof EventFields, string>>;

const initialFields: EventFields = {
  name: "ACM Web Dev Workshop",
  fee: "299",
  deadline: "20 Dec 2026, 11:59 PM",
  upiId: "acmclub@okhdfcbank",
  payeeName: "ACM Student Chapter",
  slug: "acm-web-dev",
};

function makeSlug(value: string) {
  return value.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
}

function parseDeadline(value: string): Date | null {
  const match = /^(\d{1,2})\s+([A-Za-z]{3})\s+(\d{4}),\s*(\d{1,2}):(\d{2})\s*(AM|PM)$/i.exec(value.trim());
  if (!match) return null;
  const monthIndex = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"].indexOf(match[2].toLowerCase());
  const day = Number(match[1]);
  const year = Number(match[3]);
  const hourInput = Number(match[4]);
  const minute = Number(match[5]);
  const period = match[6].toUpperCase();
  if (monthIndex < 0 || hourInput < 1 || hourInput > 12 || minute > 59) return null;
  const hour = hourInput % 12 + (period === "PM" ? 12 : 0);
  const result = new Date(year, monthIndex, day, hour, minute);
  return result.getFullYear() === year && result.getMonth() === monthIndex && result.getDate() === day ? result : null;
}

function getErrors(fields: EventFields): EventFieldErrors {
  const errors: EventFieldErrors = {};
  if (!fields.name.trim()) errors.name = "Enter an event name.";
  if (!/^\d+$/.test(fields.fee) || !Number.isSafeInteger(Number(fields.fee)) || Number(fields.fee) <= 0) errors.fee = "Enter a positive whole number of rupees.";
  if (!/^[A-Za-z0-9.-]+@[A-Za-z0-9.-]+$/.test(fields.upiId.trim())) errors.upiId = "Enter a valid UPI ID like club@okhdfcbank.";
  if (!fields.payeeName.trim()) errors.payeeName = "Enter the payee name.";
  if (!fields.slug.trim() || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(fields.slug)) errors.slug = "Use lowercase letters, numbers, and hyphens only.";
  const deadline = parseDeadline(fields.deadline);
  if (!deadline || deadline.getTime() <= Date.now()) errors.deadline = "Choose a deadline in the future.";
  return errors;
}

function FieldError({ id, message }: { id: string; message?: string }) {
  return message ? <p className="create-field-error" id={id} role="alert">{message}</p> : null;
}

export function CreateEventForm() {
  const [fields, setFields] = useState<EventFields>(initialFields);
  const [errors, setErrors] = useState<EventFieldErrors>({});
  const [slugWasEdited, setSlugWasEdited] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [createdEvent, setCreatedEvent] = useState<Event | null>(null);
  const [copied, setCopied] = useState(false);

  function updateField<K extends keyof EventFields>(field: K, value: EventFields[K]) {
    setFields((current) => ({ ...current, [field]: value }));
    setErrors((current) => ({ ...current, [field]: undefined }));
  }

  function handleNameChange(event: ChangeEvent<HTMLInputElement>) {
    const name = event.target.value;
    setFields((current) => ({ ...current, name, slug: slugWasEdited ? current.slug : makeSlug(name) }));
    setErrors((current) => ({ ...current, name: undefined, slug: undefined }));
    setCopied(false);
  }

  function handleSlugChange(event: ChangeEvent<HTMLInputElement>) {
    setSlugWasEdited(true);
    updateField("slug", event.target.value);
    setCopied(false);
  }

  async function copyShareLink() {
    const url = `https://payproof.in/e/${fields.slug}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const nextErrors = getErrors(fields);
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    setIsSubmitting(true);
    const input: CreateEventInput = {
      name: fields.name.trim(),
      slug: fields.slug.trim(),
      amountPaise: Number(fields.fee) * 100,
      upiId: fields.upiId.trim(),
      payeeName: fields.payeeName.trim(),
      deadline: parseDeadline(fields.deadline)?.toISOString() ?? "",
    };
    try {
      const eventResult = await createEvent(input);
      setCreatedEvent(eventResult);
    } catch (error) {
      setErrors((current) => ({
        ...current,
        slug: error instanceof Error ? error.message : "Could not create event. Please try again.",
      }));
    } finally {
      setIsSubmitting(false);
    }
  }

  const shareSlug = createdEvent?.slug ?? fields.slug;

  return (
    <div className="create-event-grid">
      <section className="create-form-card" aria-label="Event details">
        {createdEvent ? (
          <div className="event-created-state" role="status">
            <span className="event-created-icon"><CircleCheck size={25} aria-hidden="true" /></span>
            <h2>Event created</h2>
            <p><strong>{createdEvent.name}</strong> is ready to share with students.</p>
            <div className="created-share-link"><span>https://payproof.in/e/{createdEvent.slug}</span><button type="button" onClick={copyShareLink}><Copy size={15} aria-hidden="true" />Copy link</button></div>
            <div className="created-actions"><Link className="created-dashboard-link" href="/dashboard">Go to dashboard</Link></div>
          </div>
        ) : (
          <form className="create-event-fields" onSubmit={handleSubmit} noValidate>
            <div className="create-field">
              <label htmlFor="event-name">Event name</label>
              <input id="event-name" name="name" value={fields.name} onChange={handleNameChange} aria-invalid={Boolean(errors.name)} aria-describedby={errors.name ? "event-name-error" : undefined} className={errors.name ? "invalid" : ""} />
              <FieldError id="event-name-error" message={errors.name} />
            </div>

            <div className="create-field-grid">
              <div className="create-field">
                <label htmlFor="event-fee">Registration fee</label>
                <div className={`fee-input-wrap${errors.fee ? " invalid" : ""}`}>
                  <span aria-hidden="true">₹</span>
                  <input id="event-fee" name="fee" type="text" inputMode="numeric" value={fields.fee} onChange={(event) => updateField("fee", event.target.value)} aria-invalid={Boolean(errors.fee)} aria-describedby={errors.fee ? "event-fee-error" : "event-fee-help"} />
                </div>
                <p className="create-field-help" id="event-fee-help">Screenshots with a different amount get flagged.</p>
                <FieldError id="event-fee-error" message={errors.fee} />
              </div>
              <div className="create-field">
                <label htmlFor="event-deadline">Registration deadline</label>
                <input id="event-deadline" name="deadline" type="text" inputMode="text" placeholder="20 Dec 2026, 11:59 PM" value={fields.deadline} onChange={(event) => updateField("deadline", event.target.value)} aria-invalid={Boolean(errors.deadline)} aria-describedby={errors.deadline ? "event-deadline-error" : undefined} className={errors.deadline ? "invalid" : ""} />
                <FieldError id="event-deadline-error" message={errors.deadline} />
              </div>
            </div>

            <div className="create-field-grid">
              <div className="create-field">
                <label htmlFor="event-upi">UPI ID</label>
                <input id="event-upi" name="upiId" type="text" inputMode="text" autoCapitalize="none" value={fields.upiId} onChange={(event) => updateField("upiId", event.target.value)} aria-invalid={Boolean(errors.upiId)} aria-describedby={errors.upiId ? "event-upi-error" : "event-upi-help"} className={errors.upiId ? "invalid" : ""} />
                <p className="create-field-help" id="event-upi-help">Shown to students on the payment screen.</p>
                <FieldError id="event-upi-error" message={errors.upiId} />
              </div>
              <div className="create-field">
                <label htmlFor="event-payee">Payee name</label>
                <input id="event-payee" name="payeeName" value={fields.payeeName} onChange={(event) => updateField("payeeName", event.target.value)} aria-invalid={Boolean(errors.payeeName)} aria-describedby={errors.payeeName ? "event-payee-error" : "event-payee-help"} className={errors.payeeName ? "invalid" : ""} />
                <p className="create-field-help" id="event-payee-help">Name as it appears in UPI apps.</p>
                <FieldError id="event-payee-error" message={errors.payeeName} />
              </div>
            </div>

            <div className="create-field">
              <label htmlFor="event-slug">Registration link</label>
              <div className={`slug-input-wrap${errors.slug ? " invalid" : ""}`}>
                <span>payproof.in/e/</span>
                <input id="event-slug" name="slug" value={fields.slug} onChange={handleSlugChange} aria-invalid={Boolean(errors.slug)} aria-describedby={errors.slug ? "event-slug-error" : undefined} />
              </div>
              <FieldError id="event-slug-error" message={errors.slug} />
            </div>

            <div className="create-event-actions">
              <Link href="/dashboard" className="create-cancel-button">Cancel</Link>
              <button type="submit" className="create-submit-button" disabled={isSubmitting}>
                {isSubmitting ? <><LoaderCircle className="loading-icon" size={16} aria-hidden="true" />Creating…</> : "Create event"}
              </button>
            </div>
          </form>
        )}
      </section>

      <SharePreviewCard
        name={createdEvent?.name ?? fields.name}
        fee={createdEvent ? String(createdEvent.amountPaise / 100) : fields.fee}
        upiId={createdEvent?.upiId ?? fields.upiId}
        slug={shareSlug}
        onCopy={copyShareLink}
        copied={copied}
      />
    </div>
  );
}
