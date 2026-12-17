import type { Extraction, Flag, ReviewQueueRecord, Submission } from "@/types/payproof";

export type ExtractionRow = {
  submission_id: string;
  utr: string | null;
  amount_paise: number | null;
  payee_text: string | null;
  paid_at: string | null;
  app: Extraction["app"];
  confidence: number;
};

export type FlagRow = {
  submission_id: string;
  type: Flag["type"];
  detail: string;
};

export type SubmissionRow = {
  id: string;
  event_id: string;
  participant_name: string;
  email: string;
  roll_no: string;
  screenshot_url: string | null;
  image_hash: string | null;
  status: Submission["status"];
  created_at: string;
};

export type SubmissionWithDetailsRow = SubmissionRow & {
  extractions?: ExtractionRow | ExtractionRow[] | null;
  flags?: FlagRow | FlagRow[] | null;
};

export function mapAppLabel(app: Extraction["app"] | undefined): ReviewQueueRecord["appLabel"] {
  if (app === "phonepe") return "PhonePe";
  if (app === "paytm") return "Paytm";
  return "GPay";
}

export function mapSubmissionRow(
  row: SubmissionRow,
  screenshotUrlOverride?: string | null
): Submission {
  return {
    id: row.id,
    eventId: row.event_id,
    participantName: row.participant_name,
    email: row.email,
    rollNo: row.roll_no,
    screenshotUrl: screenshotUrlOverride !== undefined ? screenshotUrlOverride : row.screenshot_url,
    imageHash: row.image_hash ?? null,
    status: row.status,
    createdAt: row.created_at,
  };
}

export function mapReviewQueueRow(
  row: SubmissionWithDetailsRow,
  signedScreenshotUrl: string | null
): ReviewQueueRecord {
  const extractionRow = Array.isArray(row.extractions)
    ? row.extractions[0] ?? null
    : row.extractions ?? null;
  const flagRow = Array.isArray(row.flags)
    ? row.flags[0] ?? null
    : row.flags ?? null;

  const extraction: Extraction = extractionRow
    ? {
        submissionId: extractionRow.submission_id,
        utr: extractionRow.utr ?? null,
        amountPaise: extractionRow.amount_paise ?? null,
        payeeText: extractionRow.payee_text ?? null,
        paidAt: extractionRow.paid_at ?? null,
        app: extractionRow.app ?? null,
        confidence: typeof extractionRow.confidence === "number" ? extractionRow.confidence : 0,
      }
    : {
        submissionId: row.id,
        utr: null,
        amountPaise: null,
        payeeText: null,
        paidAt: null,
        app: null,
        confidence: 0,
      };

  const flag: Flag | null = flagRow
    ? {
        submissionId: flagRow.submission_id,
        type: flagRow.type,
        detail: flagRow.detail,
      }
    : null;

  return {
    submission: mapSubmissionRow(row, signedScreenshotUrl),
    extraction,
    flag,
    appLabel: mapAppLabel(extraction.app),
  };
}
