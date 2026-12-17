import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { isPublicEventClosed } from "@/lib/data";
import { evaluateSubmissionFlag } from "@/lib/flags";
import { computeDHash, hammingDistanceHex } from "@/lib/image-hash";
import type { Submission } from "@/types/payproof";

const MAX_SCREENSHOT_BYTES = 5 * 1024 * 1024;
const ALLOWED_MIME_EXTENSIONS: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};

const isEmail = (value: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);

export async function POST(request: Request) {
  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return NextResponse.json({ error: "Invalid multipart form data." }, { status: 400 });
  }

  const eventIdValue = formData.get("eventId");
  const participantNameValue = formData.get("participantName");
  const emailValue = formData.get("email");
  const rollNoValue = formData.get("rollNo");
  const screenshotValue = formData.get("screenshot");

  const eventId = typeof eventIdValue === "string" ? eventIdValue.trim() : "";
  const participantName = typeof participantNameValue === "string" ? participantNameValue.trim() : "";
  const email = typeof emailValue === "string" ? emailValue.trim() : "";
  const rollNo = typeof rollNoValue === "string" ? rollNoValue.trim() : "";

  if (!eventId) {
    return NextResponse.json({ error: "Event ID is required." }, { status: 400 });
  }
  if (!participantName) {
    return NextResponse.json({ error: "Full name is required." }, { status: 400 });
  }
  if (!isEmail(email)) {
    return NextResponse.json({ error: "Enter a valid email address." }, { status: 400 });
  }
  if (!rollNo) {
    return NextResponse.json({ error: "Roll number is required." }, { status: 400 });
  }
  if (!(screenshotValue instanceof File) || screenshotValue.size <= 0) {
    return NextResponse.json({ error: "Payment screenshot is required." }, { status: 400 });
  }

  const ext = ALLOWED_MIME_EXTENSIONS[screenshotValue.type];
  if (!ext) {
    return NextResponse.json(
      { error: "Screenshot must be a PNG, JPG/JPEG, or WebP image." },
      { status: 400 }
    );
  }
  if (screenshotValue.size >= MAX_SCREENSHOT_BYTES) {
    return NextResponse.json(
      { error: "Screenshot must be smaller than 5 MB." },
      { status: 400 }
    );
  }

  const supabase = createAdminClient();

  const { data: eventRow, error: eventError } = await supabase
    .from("events")
    .select("id, deadline, amount_paise, payee_name, upi_id, created_at")
    .eq("id", eventId)
    .maybeSingle();

  if (eventError) {
    if (eventError.code === "22P02") {
      return NextResponse.json({ error: "Event not found." }, { status: 404 });
    }
    return NextResponse.json({ error: "Failed to verify event." }, { status: 500 });
  }

  if (!eventRow) {
    return NextResponse.json({ error: "Event not found." }, { status: 404 });
  }

  const normalizedDeadline = eventRow.deadline.includes("T")
    ? eventRow.deadline.slice(0, 10)
    : eventRow.deadline;
  if (isPublicEventClosed(normalizedDeadline)) {
    return NextResponse.json(
      { error: "Registrations for this event are closed." },
      { status: 400 }
    );
  }

  const submissionId = crypto.randomUUID();
  const storagePath = `${eventId}/${submissionId}.${ext}`;
  const buffer = Buffer.from(await screenshotValue.arrayBuffer());

  let imageHash: string;
  try {
    imageHash = await computeDHash(buffer);
  } catch {
    return NextResponse.json(
      { error: "Screenshot could not be processed as a valid image." },
      { status: 400 }
    );
  }

  const { error: uploadError } = await supabase.storage
    .from("payment-screenshots")
    .upload(storagePath, buffer, {
      contentType: screenshotValue.type,
      upsert: false,
    });

  if (uploadError) {
    return NextResponse.json(
      { error: uploadError.message || "Failed to upload payment screenshot." },
      { status: 500 }
    );
  }

  const { data: inserted, error: insertError } = await supabase
    .from("submissions")
    .insert({
      id: submissionId,
      event_id: eventId,
      participant_name: participantName,
      email,
      roll_no: rollNo,
      screenshot_url: storagePath,
      image_hash: imageHash,
      status: "pending",
    })
    .select("*")
    .single();

  if (insertError || !inserted) {
    await supabase.storage.from("payment-screenshots").remove([storagePath]);
    return NextResponse.json(
      { error: insertError?.message || "Failed to save submission." },
      { status: 500 }
    );
  }

  const { data: extractionRow } = await supabase
    .from("extractions")
    .select("utr, amount_paise, payee_text, paid_at, confidence")
    .eq("submission_id", submissionId)
    .maybeSingle();

  const extraction = {
    utr: extractionRow?.utr ?? null,
    amountPaise: extractionRow?.amount_paise ?? null,
    payeeText: extractionRow?.payee_text ?? null,
    paidAt: extractionRow?.paid_at ?? null,
    confidence: typeof extractionRow?.confidence === "number" ? extractionRow.confidence : 0,
  };

  let existingUtrMatch = false;
  if (extraction.utr) {
    const { data: utrRows } = await supabase
      .from("extractions")
      .select("submission_id")
      .eq("utr", extraction.utr)
      .neq("submission_id", submissionId)
      .limit(1);
    existingUtrMatch = Boolean(utrRows && utrRows.length > 0);
  }

  const { data: hashRows } = await supabase
    .from("submissions")
    .select("id, image_hash")
    .neq("id", submissionId)
    .not("image_hash", "is", null);

  let existingImageMatch: { submissionId: string; distance: number } | null = null;
  for (const row of hashRows ?? []) {
    if (!row.image_hash) continue;
    try {
      const distance = hammingDistanceHex(imageHash, row.image_hash);
      if (distance <= 5 && (!existingImageMatch || distance < existingImageMatch.distance)) {
        existingImageMatch = { submissionId: row.id, distance };
      }
    } catch {
      // Ignore hashes with incompatible formatting.
    }
  }

  const flag = evaluateSubmissionFlag({
    submissionId,
    event: {
      amount_paise: eventRow.amount_paise,
      payee_name: eventRow.payee_name,
      upi_id: eventRow.upi_id,
      created_at: eventRow.created_at,
    },
    extraction,
    imageHash,
    existingUtrMatch,
    existingImageMatch,
  });

  if (flag) {
    const { error: flagError } = await supabase.from("flags").insert({
      submission_id: submissionId,
      type: flag.type,
      detail: flag.detail,
    });
    if (flagError) {
      console.error("Failed to insert submission flag:", flagError.message);
    }
  }

  const submission: Submission = {
    id: inserted.id,
    eventId: inserted.event_id,
    participantName: inserted.participant_name,
    email: inserted.email,
    rollNo: inserted.roll_no,
    screenshotUrl: inserted.screenshot_url ?? null,
    imageHash: inserted.image_hash ?? null,
    status: inserted.status,
    createdAt: inserted.created_at,
  };

  return NextResponse.json(submission, { status: 201 });
}
