import type { SupabaseClient } from "@supabase/supabase-js";
import type {
  DashboardEvent,
  DashboardOverview,
  DashboardReviewItem,
  Event,
  Extraction,
  Flag,
  Submission,
} from "@/types/payproof";
import {
  mapSubmissionRow,
  type ExtractionRow,
  type FlagRow,
  type SubmissionRow,
} from "@/lib/review-record";

export type EventRow = {
  id: string;
  organiser_id: string;
  name: string;
  slug: string;
  amount_paise: number;
  upi_id: string;
  payee_name: string;
  deadline: string;
  created_at: string;
};

export function mapEventRow(row: EventRow): Event {
  return {
    id: row.id,
    organiserId: row.organiser_id,
    name: row.name,
    slug: row.slug,
    amountPaise: row.amount_paise,
    upiId: row.upi_id,
    payeeName: row.payee_name,
    deadline: row.deadline.includes("T") ? row.deadline.slice(0, 10) : row.deadline,
    createdAt: row.created_at,
  };
}

export function emptyDashboardOverview(): DashboardOverview {
  return {
    stats: {
      registrations: 0,
      approved: 0,
      flagged: 0,
      collectedPaise: 0,
      newThisWeek: 0,
    },
    events: [],
    reviewItems: [],
  };
}

function formatTimeAgo(createdAt: string): string {
  const timestamp = Date.parse(createdAt);
  if (Number.isNaN(timestamp)) return "just now";

  const diffSeconds = Math.max(0, Math.floor((Date.now() - timestamp) / 1000));
  if (diffSeconds < 60) return "just now";

  const diffMinutes = Math.floor(diffSeconds / 60);
  if (diffMinutes < 60) return `${diffMinutes}m ago`;

  const diffHours = Math.floor(diffMinutes / 60);
  if (diffHours < 24) return `${diffHours}h ago`;

  const diffDays = Math.floor(diffHours / 24);
  return `${diffDays}d ago`;
}

function mapExtraction(row: ExtractionRow | undefined, submissionId: string): Extraction {
  if (!row) {
    return {
      submissionId,
      utr: null,
      amountPaise: null,
      payeeText: null,
      paidAt: null,
      app: null,
      confidence: 0,
    };
  }

  return {
    submissionId: row.submission_id,
    utr: row.utr ?? null,
    amountPaise: row.amount_paise ?? null,
    payeeText: row.payee_text ?? null,
    paidAt: row.paid_at ?? null,
    app: row.app ?? null,
    confidence: typeof row.confidence === "number" ? row.confidence : 0,
  };
}

function mapFlag(row: FlagRow): Flag {
  return {
    submissionId: row.submission_id,
    type: row.type,
    detail: row.detail,
  };
}

const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000;

export function buildDashboardOverview(
  eventRows: EventRow[],
  submissionRows: SubmissionRow[],
  flagRows: FlagRow[],
  extractionRows: ExtractionRow[]
): DashboardOverview {
  if (eventRows.length === 0) {
    return emptyDashboardOverview();
  }

  const events = eventRows.map(mapEventRow);
  const eventById = new Map<string, Event>(events.map((event) => [event.id, event]));
  const flagBySubmissionId = new Map<string, Flag>(
    flagRows.map((row) => [row.submission_id, mapFlag(row)])
  );
  const extractionBySubmissionId = new Map<string, ExtractionRow>(
    extractionRows.map((row) => [row.submission_id, row])
  );

  const countsByEventId = new Map<
    string,
    {
      total: number;
      approved: number;
      pending: number;
      flagged: number;
      rejected: number;
      newThisWeek: number;
    }
  >();

  for (const event of events) {
    countsByEventId.set(event.id, {
      total: 0,
      approved: 0,
      pending: 0,
      flagged: 0,
      rejected: 0,
      newThisWeek: 0,
    });
  }

  const weekCutoff = Date.now() - SEVEN_DAYS_MS;
  const reviewItems: DashboardReviewItem[] = [];

  for (const row of submissionRows) {
    const counts = countsByEventId.get(row.event_id);
    if (!counts) continue;

    counts.total += 1;
    if (row.status === "approved") counts.approved += 1;
    else if (row.status === "pending") counts.pending += 1;
    else if (row.status === "rejected") counts.rejected += 1;

    const createdMs = Date.parse(row.created_at);
    if (!Number.isNaN(createdMs) && createdMs >= weekCutoff) {
      counts.newThisWeek += 1;
    }

    const flag = flagBySubmissionId.get(row.id);
    if (flag && row.status === "pending") {
      counts.flagged += 1;
      const event = eventById.get(row.event_id);
      if (event) {
        const submission: Submission = mapSubmissionRow(row);
        const extraction = mapExtraction(extractionBySubmissionId.get(row.id), row.id);
        reviewItems.push({
          submission,
          extraction,
          flag,
          event,
          timeAgo: formatTimeAgo(row.created_at),
        });
      }
    }
  }

  const dashboardEvents: DashboardEvent[] = events.map((event) => {
    const counts = countsByEventId.get(event.id)!;
    return {
      event,
      feeUnit: "per student",
      registrations: counts.total,
      approved: counts.approved,
      flagged: counts.flagged,
      collectedPaise: counts.approved * event.amountPaise,
      newThisWeek: counts.newThisWeek,
    };
  });

  return {
    stats: {
      registrations: dashboardEvents.reduce((sum, item) => sum + item.registrations, 0),
      approved: dashboardEvents.reduce((sum, item) => sum + item.approved, 0),
      flagged: dashboardEvents.reduce((sum, item) => sum + item.flagged, 0),
      collectedPaise: dashboardEvents.reduce((sum, item) => sum + item.collectedPaise, 0),
      newThisWeek: dashboardEvents.reduce((sum, item) => sum + item.newThisWeek, 0),
    },
    events: dashboardEvents,
    reviewItems,
  };
}

export async function fetchDashboardOverview(
  supabase: SupabaseClient
): Promise<DashboardOverview> {
  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();

  if (userError || !user) {
    return emptyDashboardOverview();
  }

  const { data: eventData, error: eventsError } = await supabase
    .from("events")
    .select("*")
    .eq("organiser_id", user.id)
    .order("created_at", { ascending: false });

  if (eventsError) throw new Error(eventsError.message);

  const eventRows = (eventData ?? []) as EventRow[];
  if (eventRows.length === 0) {
    return emptyDashboardOverview();
  }

  const eventIds = eventRows.map((event) => event.id);
  const { data: submissionData, error: submissionsError } = await supabase
    .from("submissions")
    .select(
      "id, event_id, participant_name, email, roll_no, screenshot_url, image_hash, status, created_at"
    )
    .in("event_id", eventIds)
    .order("created_at", { ascending: false });

  if (submissionsError) throw new Error(submissionsError.message);

  const submissionRows = (submissionData ?? []) as SubmissionRow[];
  if (submissionRows.length === 0) {
    return buildDashboardOverview(eventRows, [], [], []);
  }

  const submissionIds = submissionRows.map((submission) => submission.id);
  const [{ data: flagData, error: flagsError }, { data: extractionData, error: extractionsError }] =
    await Promise.all([
      supabase
        .from("flags")
        .select("submission_id, type, detail")
        .in("submission_id", submissionIds),
      supabase
        .from("extractions")
        .select("submission_id, utr, amount_paise, payee_text, paid_at, app, confidence")
        .in("submission_id", submissionIds),
    ]);

  if (flagsError) throw new Error(flagsError.message);
  if (extractionsError) throw new Error(extractionsError.message);

  return buildDashboardOverview(
    eventRows,
    submissionRows,
    (flagData ?? []) as FlagRow[],
    (extractionData ?? []) as ExtractionRow[]
  );
}
