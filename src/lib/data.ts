import type { DashboardOverview, Event, ReviewQueueRecord, Submission } from "@/types/payproof";
import { mockEventSummaries, mockExtractions, mockFlags, mockReviewTimes, mockSubmissions } from "@/lib/mock/dashboard";
import { createMockReviewQueue } from "@/lib/mock/review-queue";

export type CreateEventInput = Pick<Event, "name" | "slug" | "amountPaise" | "upiId" | "payeeName" | "deadline">;

export type SubmitRegistrationInput = Pick<Submission, "eventId" | "participantName" | "email" | "rollNo"> & { screenshotName: string; screenshotSize: number };

let reviewQueueState: ReviewQueueRecord[] = createMockReviewQueue();

export async function getEvent(eventId: string): Promise<Event | null> {
  // TODO(Pratham): read this event from Supabase.
  return mockEventSummaries.find(({ event }) => event.id === eventId)?.event ?? null;
}

export async function getReviewQueue(eventId: string): Promise<ReviewQueueRecord[]> {
  // TODO(Pratham): join submissions, extractions, and flags from Supabase.
  return reviewQueueState.filter(({ submission }) => submission.eventId === eventId).map((item) => ({ ...item }));
}

export async function reviewSubmission(id: string, status: "approved" | "rejected"): Promise<ReviewQueueRecord> {
  // TODO(Pratham): PATCH /api/submissions/[id].
  await new Promise<void>((resolve) => window.setTimeout(resolve, 220));
  const item = reviewQueueState.find(({ submission }) => submission.id === id);
  if (!item) throw new Error("Submission not found");
  const updated = { ...item, submission: { ...item.submission, status } };
  reviewQueueState = reviewQueueState.map((row) => row.submission.id === id ? updated : row);
  return { ...updated };
}

export async function getApprovedReviewQueue(eventId: string): Promise<ReviewQueueRecord[]> {
  // TODO(Pratham): use the server export endpoint for larger exports.
  return reviewQueueState.filter(({ submission }) => submission.eventId === eventId && submission.status === "approved").map((item) => ({ ...item }));
}

export async function getPublicEventBySlug(slug: string): Promise<Event | null> {
  // TODO(Pratham): read the public event by slug from Supabase.
  const events = mockEventSummaries.map(({ event }) => event);
  if (slug === "closed-workshop") {
    const sample = events.find((event) => event.slug === "acm-web-dev");
    return sample ? { ...sample, id: "closed-workshop", slug, name: "Past Web Dev Workshop", deadline: "2026-12-01" } : null;
  }
  const event = events.find((item) => item.slug === slug);
  return event ? { ...event, upiId: "acmclub@okhdfcbank" } : null;
}

export function isPublicEventClosed(deadline: string): boolean {
  return new Date(`${deadline}T23:59:59`).getTime() < Date.now();
}

export async function submitRegistration(input: SubmitRegistrationInput): Promise<Submission> {
  // TODO(Pratham): POST /api/submissions with screenshot upload at the handler.
  await new Promise<void>((resolve) => window.setTimeout(resolve, 650));
  return {
    id: `submission-${Date.now()}`,
    eventId: input.eventId,
    participantName: input.participantName,
    email: input.email,
    rollNo: input.rollNo,
    screenshotUrl: null,
    imageHash: null,
    status: "pending",
    createdAt: new Date().toISOString(),
  };
}

export async function createEvent(input: CreateEventInput): Promise<Event> {
  // TODO(Pratham): insert the event into the Supabase events table.
  await new Promise<void>((resolve) => window.setTimeout(resolve, 450));
  return {
    ...input,
    id: `event-${input.slug}-${Date.now()}`,
    organiserId: "org-acm",
    createdAt: new Date().toISOString(),
  };
}

export async function getDashboardOverview(): Promise<DashboardOverview> {
  // TODO(Pratham): replace this mock read with Supabase event aggregates and submission queries.
  const events = mockEventSummaries.map((summary) => ({
    ...summary,
    collectedPaise: summary.approved * summary.event.amountPaise,
  }));
  const eventById = new Map(events.map(({ event }) => [event.id, event]));
  const submissionById = new Map(mockSubmissions.map((submission) => [submission.id, submission]));
  const extractionById = new Map(mockExtractions.map((extraction) => [extraction.submissionId, extraction]));
  const flagsBySubmission = new Map(mockFlags.map((flag) => [flag.submissionId, flag]));
  const reviewItems = Object.entries(mockReviewTimes).flatMap(([submissionId, timeAgo]) => {
    const submission = submissionById.get(submissionId);
    const extraction = extractionById.get(submissionId);
    const flag = flagsBySubmission.get(submissionId);
    const event = submission ? eventById.get(submission.eventId) : undefined;
    return submission && extraction && flag && event ? [{ submission, extraction, flag, event, timeAgo }] : [];
  });

  return {
    stats: {
      registrations: events.reduce((sum, item) => sum + item.registrations, 0),
      approved: events.reduce((sum, item) => sum + item.approved, 0),
      flagged: events.reduce((sum, item) => sum + item.flagged, 0),
      collectedPaise: events.reduce((sum, item) => sum + item.collectedPaise, 0),
      newThisWeek: events.reduce((sum, item) => sum + item.newThisWeek, 0),
    },
    events,
    reviewItems,
  };
}

export async function getEvents(): Promise<Event[]> {
  // TODO(Pratham): replace with the organiser's Supabase events query.
  return mockEventSummaries.map(({ event }) => event);
}

export async function getSubmissions(eventId: string): Promise<Submission[]> {
  // TODO(Pratham): replace with the selected event's Supabase submissions query.
  return mockSubmissions.filter((submission) => submission.eventId === eventId);
}
