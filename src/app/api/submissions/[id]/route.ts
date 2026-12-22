import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { mapReviewQueueRow, type SubmissionWithDetailsRow } from "@/lib/review-record";

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;

  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const status =
    typeof body === "object" && body !== null && "status" in body
      ? (body as { status: unknown }).status
      : undefined;

  if (status !== "approved" && status !== "rejected") {
    return NextResponse.json(
      { error: 'Status must be "approved" or "rejected".' },
      { status: 400 }
    );
  }

  const admin = createAdminClient();
  const { data: existing, error: fetchError } = await admin
    .from("submissions")
    .select("id, event_id, events!inner(organiser_id)")
    .eq("id", id)
    .maybeSingle();

  if (fetchError) {
    if (fetchError.code === "22P02") {
      return NextResponse.json({ error: "Submission not found." }, { status: 404 });
    }
    return NextResponse.json({ error: fetchError.message }, { status: 500 });
  }

  if (!existing) {
    return NextResponse.json({ error: "Submission not found." }, { status: 404 });
  }

  const eventRow = Array.isArray(existing.events) ? existing.events[0] : existing.events;
  if (!eventRow || eventRow.organiser_id !== user.id) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { data: updated, error: updateError } = await admin
    .from("submissions")
    .update({ status })
    .eq("id", id)
    .select("*, extractions(*), flags(*)")
    .single();

  if (updateError || !updated) {
    return NextResponse.json(
      { error: updateError?.message || "Failed to update submission." },
      { status: 500 }
    );
  }

  const updatedRow = updated as SubmissionWithDetailsRow;
  let signedScreenshotUrl: string | null = null;
  if (updatedRow.screenshot_url) {
    const { data: signedData } = await admin.storage
      .from("payment-screenshots")
      .createSignedUrl(updatedRow.screenshot_url, 86400);
    signedScreenshotUrl = signedData?.signedUrl ?? null;
  }

  return NextResponse.json(mapReviewQueueRow(updatedRow, signedScreenshotUrl), {
    status: 200,
  });
}
