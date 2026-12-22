import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { mapEventRow, type EventRow } from "@/lib/dashboard-overview";

async function authorizeEvent(eventId: string) {
  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return { error: NextResponse.json({ error: "Unauthorized" }, { status: 401 }) };
  }

  const admin = createAdminClient();
  const { data: eventRow, error: fetchError } = await admin
    .from("events")
    .select("*")
    .eq("id", eventId)
    .maybeSingle();

  if (fetchError) {
    if (fetchError.code === "22P02") {
      return { error: NextResponse.json({ error: "Event not found." }, { status: 404 }) };
    }
    return { error: NextResponse.json({ error: fetchError.message }, { status: 500 }) };
  }

  if (!eventRow) {
    return { error: NextResponse.json({ error: "Event not found." }, { status: 404 }) };
  }

  if (eventRow.organiser_id !== user.id) {
    return { error: NextResponse.json({ error: "Forbidden" }, { status: 403 }) };
  }

  return { admin, eventRow: eventRow as EventRow };
}

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ eventId: string }> }
) {
  const { eventId } = await params;
  const auth = await authorizeEvent(eventId);
  if ("error" in auth) return auth.error;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  if (typeof body !== "object" || body === null) {
    return NextResponse.json({ error: "Invalid request payload." }, { status: 400 });
  }

  const payload = body as Record<string, unknown>;
  const updates: Record<string, string | number> = {};

  if (typeof payload.name === "string") {
    const trimmed = payload.name.trim();
    if (!trimmed) {
      return NextResponse.json({ error: "Event name cannot be empty." }, { status: 400 });
    }
    updates.name = trimmed;
  }

  if (typeof payload.upiId === "string") {
    const trimmed = payload.upiId.trim();
    if (!/^[A-Za-z0-9.-]+@[A-Za-z0-9.-]+$/.test(trimmed)) {
      return NextResponse.json({ error: "Enter a valid UPI ID." }, { status: 400 });
    }
    updates.upi_id = trimmed;
  }

  if (typeof payload.payeeName === "string") {
    const trimmed = payload.payeeName.trim();
    if (!trimmed) {
      return NextResponse.json({ error: "Payee name cannot be empty." }, { status: 400 });
    }
    updates.payee_name = trimmed;
  }

  if (typeof payload.amountPaise === "number") {
    if (!Number.isSafeInteger(payload.amountPaise) || payload.amountPaise <= 0) {
      return NextResponse.json({ error: "Amount must be a positive number." }, { status: 400 });
    }
    updates.amount_paise = payload.amountPaise;
  }

  if (typeof payload.deadline === "string") {
    const parsed = Date.parse(payload.deadline);
    if (Number.isNaN(parsed)) {
      return NextResponse.json({ error: "Enter a valid deadline." }, { status: 400 });
    }
    updates.deadline = new Date(parsed).toISOString();
  }

  if (Object.keys(updates).length === 0) {
    return NextResponse.json({ error: "No valid fields provided to update." }, { status: 400 });
  }

  const { data: updated, error: updateError } = await auth.admin
    .from("events")
    .update(updates)
    .eq("id", eventId)
    .select("*")
    .single();

  if (updateError || !updated) {
    return NextResponse.json(
      { error: updateError?.message || "Failed to update event." },
      { status: 500 }
    );
  }

  return NextResponse.json(mapEventRow(updated as EventRow), { status: 200 });
}

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ eventId: string }> }
) {
  const { eventId } = await params;
  const auth = await authorizeEvent(eventId);
  if ("error" in auth) return auth.error;

  const { data: submissions } = await auth.admin
    .from("submissions")
    .select("screenshot_url")
    .eq("event_id", eventId);

  const paths = (submissions ?? [])
    .map((row) => row.screenshot_url)
    .filter((value): value is string => Boolean(value));

  if (paths.length > 0) {
    await auth.admin.storage.from("payment-screenshots").remove(paths);
  }

  const { error: deleteError } = await auth.admin.from("events").delete().eq("id", eventId);
  if (deleteError) {
    return NextResponse.json({ error: deleteError.message }, { status: 500 });
  }

  return NextResponse.json({ deleted: true }, { status: 200 });
}
