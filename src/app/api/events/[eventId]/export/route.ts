import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import type { Extraction } from "@/types/payproof";

type ExportExtractionRow = {
  utr: string | null;
  amount_paise: number | null;
  app: Extraction["app"];
  paid_at: string | null;
};

type ExportSubmissionRow = {
  participant_name: string;
  email: string;
  roll_no: string;
  created_at: string;
  extractions: ExportExtractionRow | ExportExtractionRow[] | null;
};

function escapeCsvCell(value: string | number | null | undefined): string {
  const raw = value === null || value === undefined ? "" : String(value);
  const safe = /^[=+\-@]/.test(raw) ? `'${raw}` : raw;
  if (/[",\r\n]/.test(safe)) {
    return `"${safe.replaceAll('"', '""')}"`;
  }
  return safe;
}

function formatApp(app: Extraction["app"] | undefined): string {
  if (app === "gpay") return "GPay";
  if (app === "phonepe") return "PhonePe";
  if (app === "paytm") return "Paytm";
  if (app === "other") return "Other";
  return "";
}

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ eventId: string }> }
) {
  const { eventId } = await params;

  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const admin = createAdminClient();
  const { data: eventRow, error: eventError } = await admin
    .from("events")
    .select("id, organiser_id, slug, amount_paise")
    .eq("id", eventId)
    .maybeSingle();

  if (eventError) {
    if (eventError.code === "22P02") {
      return NextResponse.json({ error: "Event not found." }, { status: 404 });
    }
    return NextResponse.json({ error: eventError.message }, { status: 500 });
  }

  if (!eventRow) {
    return NextResponse.json({ error: "Event not found." }, { status: 404 });
  }

  if (eventRow.organiser_id !== user.id) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { data: submissionRows, error: submissionsError } = await admin
    .from("submissions")
    .select(
      "participant_name, email, roll_no, created_at, extractions(utr, amount_paise, app, paid_at)"
    )
    .eq("event_id", eventId)
    .eq("status", "approved")
    .order("created_at", { ascending: true });

  if (submissionsError) {
    return NextResponse.json({ error: submissionsError.message }, { status: 500 });
  }

  const header = [
    "Name",
    "Email",
    "Roll No",
    "UTR",
    "Amount (INR)",
    "App",
    "Paid At",
    "Submitted At",
  ];

  const rows = ((submissionRows ?? []) as ExportSubmissionRow[]).map((row) => {
    const extraction = Array.isArray(row.extractions)
      ? row.extractions[0] ?? null
      : row.extractions ?? null;
    const amountPaise = extraction?.amount_paise ?? eventRow.amount_paise;
    const amountInr = (amountPaise / 100).toFixed(2);

    return [
      row.participant_name,
      row.email,
      row.roll_no,
      extraction?.utr ?? "",
      amountInr,
      formatApp(extraction?.app),
      extraction?.paid_at ?? "",
      row.created_at,
    ];
  });

  const csv = [header, ...rows]
    .map((line) => line.map((cell) => escapeCsvCell(cell)).join(","))
    .join("\r\n");

  const safeSlug = eventRow.slug.replace(/[^a-zA-Z0-9_-]/g, "-");

  return new NextResponse(csv, {
    status: 200,
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${safeSlug}-approved.csv"`,
    },
  });
}
