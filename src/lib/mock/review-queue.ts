import type { Extraction, Flag, ReviewQueueRecord, Submission } from "@/types/payproof";

const eventId = "acm-web-dev";
const eventFee = 29900;

function record(
  id: string,
  participantName: string,
  rollNo: string,
  email: string,
  amountPaise: number,
  utr: string | null,
  app: ReviewQueueRecord["appLabel"],
  status: Submission["status"],
  flag: Flag | null,
  createdAt: string,
  confidence = 0.98,
): ReviewQueueRecord {
  const appKey = app === "GPay" ? "gpay" : app === "PhonePe" ? "phonepe" : "paytm";
  const submission: Submission = {
    id,
    eventId,
    participantName,
    email,
    rollNo,
    screenshotUrl: null,
    imageHash: `image-${id}`,
    status,
    createdAt,
  };
  const extraction: Extraction = {
    submissionId: id,
    utr,
    amountPaise,
    payeeText: flag?.type === "wrong_payee" ? "Personal UPI" : "ACM Student Chapter",
    paidAt: createdAt,
    app: appKey,
    confidence,
  };
  return { submission, extraction, flag, appLabel: app };
}

export function createMockReviewQueue(): ReviewQueueRecord[] {
  const rows: ReviewQueueRecord[] = [
    record("review-kabir", "Kabir Mehta", "CS-187", "kabir@cs.edu", 29900, "428193847562", "PhonePe", "pending", { submissionId: "review-kabir", type: "duplicate_utr", detail: "This transaction was already submitted by Riya Patel (CS-214) at 6:31 PM. One payment can't register two students." }, "2026-12-16T13:12:00.000Z", 0.98),
    record("review-sana", "Sana Nair", "CS-096", "sana@cs.edu", 19900, "991204837465", "Paytm", "pending", { submissionId: "review-sana", type: "amount_mismatch", detail: "The screenshot shows ₹199, but this event requires ₹299. Ask the student to check the payment amount." }, "2026-12-16T12:30:00.000Z", 0.93),
    record("review-devika", "Devika Rao", "IT-142", "devika@cs.edu", 29900, null, "GPay", "pending", { submissionId: "review-devika", type: "missing_utr", detail: "No UTR could be read from this screenshot. Ask the student to upload a clearer payment receipt." }, "2026-12-16T10:55:00.000Z", 0.71),
    record("review-arjun", "Arjun Singh", "CS-231", "arjun@cs.edu", 29900, "771209384756", "GPay", "pending", { submissionId: "review-arjun", type: "reused_image", detail: "This screenshot matches an image submitted before. Confirm the payment belongs to this student." }, "2026-12-16T10:10:00.000Z", 0.89),
    record("review-riya", "Riya Patel", "CS-214", "riya@cs.edu", 29900, "428193847562", "GPay", "approved", null, "2026-12-16T13:01:00.000Z", 0.99),
    record("review-aarav", "Aarav Sharma", "CS-058", "aarav@cs.edu", 29900, "663420918375", "PhonePe", "approved", null, "2026-12-16T09:42:00.000Z", 0.99),
  ];

  // Fill the demo to the dashboard's target totals without maintaining hundreds of hand-written rows.
  for (let index = 7; index <= 312; index += 1) {
    const serial = String(index).padStart(3, "0");
    const isExtraFlag = index === 7;
    const status: Submission["status"] = isExtraFlag ? "pending" : index <= 273 ? "approved" : index <= 307 ? "pending" : "rejected";
    const utr = String(600000000000 + index * 173).padStart(12, "0");
    const flag = isExtraFlag ? { submissionId: `review-${serial}`, type: "wrong_payee" as const, detail: "The payment appears to have gone to a different payee. Confirm the recipient with the student." } : null;
    rows.push(record(`review-${serial}`, `Student ${serial}`, `CS-${serial}`, `student${serial}@cs.edu`, eventFee, utr, index % 3 === 0 ? "PhonePe" : index % 3 === 1 ? "GPay" : "Paytm", status, flag, `2026-12-${String(15 - (index % 15)).padStart(2, "0")}T08:00:00.000Z`));
  }
  return rows;
}
