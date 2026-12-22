import type { DashboardOverview, Event, ReviewQueueRecord, Submission } from "@/types/payproof";
import { createClient } from "@/lib/supabase/client";
import {
  fetchDashboardOverview,
  mapEventRow,
  type EventRow,
} from "@/lib/dashboard-overview";
import {
  mapReviewQueueRow,
  mapSubmissionRow,
  type SubmissionRow,
  type SubmissionWithDetailsRow,
} from "@/lib/review-record";

export type CreateEventInput = Pick<Event, "name" | "slug" | "amountPaise" | "upiId" | "payeeName" | "deadline">;

export type SubmitRegistrationInput = Pick<Submission, "eventId" | "participantName" | "email" | "rollNo"> & { screenshotName: string; screenshotSize: number; screenshotFile?: File };

export async function getEvent(eventId: string): Promise<Event | null> {
  const supabase = createClient();
  const { data, error } = await supabase
    .from("events")
    .select("*")
    .eq("id", eventId)
    .maybeSingle();

  if (error) {
    if (error.code === "22P02" || error.code === "PGRST116") return null;
    throw new Error(error.message);
  }

  return data ? mapEventRow(data as EventRow) : null;
}

export async function getReviewQueue(eventId: string): Promise<ReviewQueueRecord[]> {
  const supabase = createClient();
  const { data, error } = await supabase
    .from("submissions")
    .select("*, extractions(*), flags(*)")
    .eq("event_id", eventId)
    .order("created_at", { ascending: false });

  if (error) throw new Error(error.message);

  const rows = (data ?? []) as SubmissionWithDetailsRow[];

  return Promise.all(
    rows.map(async (row) => {
      let signedScreenshotUrl: string | null = null;
      if (row.screenshot_url) {
        const { data: signedData } = await supabase.storage
          .from("payment-screenshots")
          .createSignedUrl(row.screenshot_url, 3600);
        signedScreenshotUrl = signedData?.signedUrl ?? null;
      }
      return mapReviewQueueRow(row, signedScreenshotUrl);
    })
  );
}

export async function reviewSubmission(id: string, status: "approved" | "rejected"): Promise<ReviewQueueRecord> {
  const response = await fetch(`/api/submissions/${id}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ status }),
  });

  const payload = (await response.json().catch(() => null)) as
    | (ReviewQueueRecord & { error?: string })
    | { error?: string }
    | null;

  if (!response.ok) {
    throw new Error(payload?.error || "Failed to update submission.");
  }

  return payload as ReviewQueueRecord;
}

export async function getApprovedReviewQueue(eventId: string): Promise<ReviewQueueRecord[]> {
  const queue = await getReviewQueue(eventId);
  return queue.filter(({ submission }) => submission.status === "approved");
}

export async function getPublicEventBySlug(slug: string): Promise<Event | null> {
  const supabase = createClient();
  const { data, error } = await supabase
    .from("events")
    .select("*")
    .eq("slug", slug)
    .maybeSingle();

  if (error) throw new Error(error.message);
  return data ? mapEventRow(data as EventRow) : null;
}

export function isPublicEventClosed(deadline: string): boolean {
  const trimmed = deadline.trim();
  if (!trimmed) return false;
  const parsed = trimmed.includes("T")
    ? new Date(trimmed)
    : new Date(`${trimmed}T23:59:59+05:30`);
  if (Number.isNaN(parsed.getTime())) return false;
  return parsed.getTime() < Date.now();
}

export async function submitRegistration(input: SubmitRegistrationInput): Promise<Submission> {
  if (!input.screenshotFile) {
    throw new Error("Please upload your payment screenshot.");
  }

  const formData = new FormData();
  formData.append("eventId", input.eventId);
  formData.append("participantName", input.participantName);
  formData.append("email", input.email);
  formData.append("rollNo", input.rollNo);
  formData.append("screenshot", input.screenshotFile);

  const response = await fetch("/api/submissions", {
    method: "POST",
    body: formData,
  });

  const payload = (await response.json().catch(() => null)) as
    | (Submission & { error?: string })
    | { error?: string }
    | null;

  if (!response.ok) {
    throw new Error(payload?.error || "Failed to submit registration.");
  }

  return payload as Submission;
}

export async function createEvent(input: CreateEventInput): Promise<Event> {
  const supabase = createClient();
  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();

  if (userError || !user) {
    throw new Error("You must be logged in to create an event.");
  }

  const { data, error } = await supabase
    .from("events")
    .insert({
      organiser_id: user.id,
      name: input.name,
      slug: input.slug,
      amount_paise: input.amountPaise,
      upi_id: input.upiId,
      payee_name: input.payeeName,
      deadline: input.deadline,
    })
    .select("*")
    .single();

  if (error) {
    if (error.code === "23505" || /duplicate|unique/i.test(error.message)) {
      throw new Error("This registration link slug is already taken. Try another.");
    }
    throw new Error(error.message);
  }

  return mapEventRow(data as EventRow);
}

export async function updateEvent(
  eventId: string,
  input: Partial<Pick<Event, "name" | "amountPaise" | "upiId" | "payeeName" | "deadline">>
): Promise<Event> {
  const response = await fetch(`/api/events/${eventId}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
  });

  const payload = (await response.json().catch(() => null)) as
    | (Event & { error?: string })
    | { error?: string }
    | null;

  if (!response.ok) {
    throw new Error(payload?.error || "Failed to update event.");
  }

  return payload as Event;
}

export async function deleteEvent(eventId: string): Promise<void> {
  const response = await fetch(`/api/events/${eventId}`, {
    method: "DELETE",
  });

  if (!response.ok) {
    const payload = (await response.json().catch(() => null)) as { error?: string } | null;
    throw new Error(payload?.error || "Failed to delete event.");
  }
}

export async function getDashboardOverview(): Promise<DashboardOverview> {
  return fetchDashboardOverview(createClient());
}

export async function getEvents(): Promise<Event[]> {
  const supabase = createClient();
  const { data, error } = await supabase
    .from("events")
    .select("*")
    .order("created_at", { ascending: false });

  if (error) throw new Error(error.message);
  return (data ?? []).map((row) => mapEventRow(row as EventRow));
}

export async function getSubmissions(eventId: string): Promise<Submission[]> {
  const supabase = createClient();

  const { data, error } = await supabase
    .from("submissions")
    .select("*")
    .eq("event_id", eventId)
    .order("created_at", { ascending: false });

  if (error) throw new Error(error.message);
  return ((data ?? []) as SubmissionRow[]).map((row) => mapSubmissionRow(row));
}
