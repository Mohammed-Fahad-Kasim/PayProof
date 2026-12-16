import type { Event, Extraction, Flag, Submission } from "@/types/payproof";

export type MockEventSummary = {
  event: Event;
  feeUnit: "per student" | "per team";
  registrations: number;
  approved: number;
  flagged: number;
  newThisWeek: number;
};

export const mockEventSummaries: MockEventSummary[] = [
  {
    event: {
      id: "acm-web-dev",
      organiserId: "org-acm",
      name: "ACM Web Dev Workshop",
      slug: "acm-web-dev",
      amountPaise: 29900,
      upiId: "acmclub@okaxis",
      payeeName: "ACM Student Chapter",
      deadline: "2026-12-20",
      createdAt: "2026-11-12T09:00:00.000Z",
    },
    feeUnit: "per student",
    registrations: 312,
    approved: 268,
    flagged: 5,
    newThisWeek: 312,
  },
  {
    event: {
      id: "hacknight-2026",
      organiserId: "org-acm",
      name: "HackNight 2026 — Team Entry",
      slug: "hacknight-2026",
      amountPaise: 49900,
      upiId: "acmclub@okaxis",
      payeeName: "ACM Student Chapter",
      deadline: "2026-12-28",
      createdAt: "2026-11-20T09:00:00.000Z",
    },
    feeUnit: "per team",
    registrations: 118,
    approved: 104,
    flagged: 3,
    newThisWeek: 0,
  },
  {
    event: {
      id: "git-bootcamp",
      organiserId: "org-acm",
      name: "Git & GitHub Bootcamp",
      slug: "git-bootcamp",
      amountPaise: 19900,
      upiId: "acmclub@okaxis",
      payeeName: "ACM Student Chapter",
      deadline: "2027-01-05",
      createdAt: "2026-11-29T09:00:00.000Z",
    },
    feeUnit: "per student",
    registrations: 56,
    approved: 52,
    flagged: 0,
    newThisWeek: 0,
  },
];

export const mockSubmissions: Submission[] = [
  { id: "sub-riya", eventId: "acm-web-dev", participantName: "Riya Patel", email: "riya.patel@example.edu", rollNo: "CS24B017", screenshotUrl: null, imageHash: "hash-riya", status: "approved", createdAt: "2026-12-16T08:00:00.000Z" },
  { id: "sub-kabir", eventId: "acm-web-dev", participantName: "Kabir Mehta", email: "kabir.mehta@example.edu", rollNo: "CS24B031", screenshotUrl: null, imageHash: "hash-kabir", status: "pending", createdAt: "2026-12-16T08:10:00.000Z" },
  { id: "sub-sana", eventId: "acm-web-dev", participantName: "Sana Nair", email: "sana.nair@example.edu", rollNo: "IT24B009", screenshotUrl: null, imageHash: "hash-sana", status: "pending", createdAt: "2026-12-16T07:22:00.000Z" },
  { id: "sub-aarav", eventId: "acm-web-dev", participantName: "Aarav Sharma", email: "aarav.sharma@example.edu", rollNo: "CS24B044", screenshotUrl: null, imageHash: "hash-aarav", status: "approved", createdAt: "2026-12-16T06:40:00.000Z" },
  { id: "sub-devika", eventId: "hacknight-2026", participantName: "Devika Rao", email: "devika.rao@example.edu", rollNo: "CS23B062", screenshotUrl: null, imageHash: "hash-devika", status: "pending", createdAt: "2026-12-16T05:10:00.000Z" },
  { id: "sub-ishaan", eventId: "acm-web-dev", participantName: "Ishaan Gupta", email: "ishaan.gupta@example.edu", rollNo: "EC24B022", screenshotUrl: null, imageHash: "hash-reused", status: "pending", createdAt: "2026-12-15T16:00:00.000Z" },
  { id: "sub-mira", eventId: "hacknight-2026", participantName: "Mira Das", email: "mira.das@example.edu", rollNo: "CS24B056", screenshotUrl: null, imageHash: "hash-mira", status: "pending", createdAt: "2026-12-15T15:15:00.000Z" },
  { id: "sub-arjun", eventId: "acm-web-dev", participantName: "Arjun Rao", email: "arjun.rao@example.edu", rollNo: "IT23B015", screenshotUrl: null, imageHash: "hash-arjun", status: "rejected", createdAt: "2026-12-15T12:30:00.000Z" },
  { id: "sub-nisha", eventId: "hacknight-2026", participantName: "Nisha Kapoor", email: "nisha.kapoor@example.edu", rollNo: "CS24B071", screenshotUrl: null, imageHash: "hash-nisha", status: "pending", createdAt: "2026-12-15T11:00:00.000Z" },
  { id: "sub-vikram", eventId: "git-bootcamp", participantName: "Vikram Iyer", email: "vikram.iyer@example.edu", rollNo: "CS24B083", screenshotUrl: null, imageHash: "hash-vikram", status: "approved", createdAt: "2026-12-15T10:15:00.000Z" },
  { id: "sub-ananya", eventId: "git-bootcamp", participantName: "Ananya Bose", email: "ananya.bose@example.edu", rollNo: "IT24B028", screenshotUrl: null, imageHash: "hash-ananya", status: "approved", createdAt: "2026-12-15T09:30:00.000Z" },
  { id: "sub-rohan", eventId: "acm-web-dev", participantName: "Rohan Kulkarni", email: "rohan.k@example.edu", rollNo: "CS24B092", screenshotUrl: null, imageHash: "hash-rohan", status: "approved", createdAt: "2026-12-14T15:00:00.000Z" },
];

export const mockExtractions: Extraction[] = [
  { submissionId: "sub-riya", utr: "528193847562", amountPaise: 29900, payeeText: "ACM Student Chapter", paidAt: "2026-12-16T07:55:00.000Z", app: "gpay", confidence: 0.99 },
  { submissionId: "sub-kabir", utr: "428193847562", amountPaise: 29900, payeeText: "ACM Student Chapter", paidAt: "2026-12-16T08:05:00.000Z", app: "phonepe", confidence: 0.96 },
  { submissionId: "sub-sana", utr: "991204837465", amountPaise: 19900, payeeText: "ACM Student Chapter", paidAt: "2026-12-16T07:20:00.000Z", app: "paytm", confidence: 0.93 },
  { submissionId: "sub-aarav", utr: "771209384756", amountPaise: 29900, payeeText: "ACM Student Chapter", paidAt: "2026-12-16T06:35:00.000Z", app: "gpay", confidence: 0.99 },
  { submissionId: "sub-devika", utr: null, amountPaise: 49900, payeeText: "ACM Student Chapter", paidAt: "2026-12-16T05:05:00.000Z", app: "phonepe", confidence: 0.71 },
  { submissionId: "sub-ishaan", utr: "625193817420", amountPaise: 29900, payeeText: "ACM Student Chapter", paidAt: "2026-12-15T15:55:00.000Z", app: "gpay", confidence: 0.88 },
  { submissionId: "sub-mira", utr: "736291840527", amountPaise: 49900, payeeText: "Personal UPI", paidAt: "2026-12-15T15:10:00.000Z", app: "phonepe", confidence: 0.96 },
  { submissionId: "sub-arjun", utr: "441902837561", amountPaise: 29900, payeeText: "ACM Student Chapter", paidAt: "2026-11-20T10:00:00.000Z", app: "paytm", confidence: 0.97 },
  { submissionId: "sub-nisha", utr: "839201748562", amountPaise: 49900, payeeText: "ACM Student Chapter", paidAt: "2026-12-15T10:55:00.000Z", app: "other", confidence: 0.42 },
  { submissionId: "sub-vikram", utr: "674829103756", amountPaise: 19900, payeeText: "ACM Student Chapter", paidAt: "2026-12-15T10:10:00.000Z", app: "gpay", confidence: 0.99 },
  { submissionId: "sub-ananya", utr: "928471036254", amountPaise: 19900, payeeText: "ACM Student Chapter", paidAt: "2026-12-15T09:25:00.000Z", app: "phonepe", confidence: 0.98 },
  { submissionId: "sub-rohan", utr: "102938475612", amountPaise: 29900, payeeText: "ACM Student Chapter", paidAt: "2026-12-14T14:55:00.000Z", app: "gpay", confidence: 0.98 },
];

export const mockFlags: Flag[] = [
  { submissionId: "sub-kabir", type: "duplicate_utr", detail: "Same UTR as Riya Patel's submission" },
  { submissionId: "sub-sana", type: "amount_mismatch", detail: "Submitted amount is below the event fee" },
  { submissionId: "sub-devika", type: "missing_utr", detail: "No readable UTR was found" },
  { submissionId: "sub-ishaan", type: "reused_image", detail: "Screenshot matches another submission image" },
  { submissionId: "sub-mira", type: "wrong_payee", detail: "Payee does not match the event organiser" },
  { submissionId: "sub-arjun", type: "old_payment", detail: "Payment date is older than the allowed window" },
  { submissionId: "sub-nisha", type: "low_confidence", detail: "Extraction confidence is below the review threshold" },
  { submissionId: "sub-rohan", type: "duplicate_utr", detail: "UTR appears on another event submission" },
];

export const mockReviewTimes: Record<string, string> = {
  "sub-kabir": "12 min ago",
  "sub-sana": "1 hr ago",
  "sub-devika": "3 hrs ago",
};
