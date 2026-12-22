import type { DashboardOverview, Event, ReviewQueueRecord } from "@/types/payproof";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import {
  fetchDashboardOverview,
  mapEventRow,
  type EventRow,
} from "@/lib/dashboard-overview";
import {
  mapReviewQueueRow,
  type SubmissionWithDetailsRow,
} from "@/lib/review-record";

export async function getEvent(eventId: string): Promise<Event | null> {
  const supabase = await createClient();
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
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("submissions")
    .select("*, extractions(*), flags(*)")
    .eq("event_id", eventId)
    .order("created_at", { ascending: false });

  if (error) throw new Error(error.message);

  const rows = (data ?? []) as SubmissionWithDetailsRow[];
  const admin = createAdminClient();

  return Promise.all(
    rows.map(async (row) => {
      let signedScreenshotUrl: string | null = null;
      if (row.screenshot_url) {
        const { data: signedData } = await admin.storage
          .from("payment-screenshots")
          .createSignedUrl(row.screenshot_url, 86400);
        signedScreenshotUrl = signedData?.signedUrl ?? null;
      }
      return mapReviewQueueRow(row, signedScreenshotUrl);
    })
  );
}

export async function getDashboardOverview(): Promise<DashboardOverview> {
  return fetchDashboardOverview(await createClient());
}
