export type Event = {
  id: string;
  organiserId: string;
  name: string;
  slug: string;
  amountPaise: number;
  upiId: string;
  payeeName: string;
  deadline: string;
  createdAt: string;
};

export type Submission = {
  id: string;
  eventId: string;
  participantName: string;
  email: string;
  rollNo: string;
  screenshotUrl: string | null;
  imageHash: string | null;
  status: "pending" | "approved" | "rejected";
  createdAt: string;
};

export type Extraction = {
  submissionId: string;
  utr: string | null;
  amountPaise: number | null;
  payeeText: string | null;
  paidAt: string | null;
  app: "gpay" | "phonepe" | "paytm" | "other" | null;
  confidence: number;
};

export type Flag = {
  submissionId: string;
  type:
    | "duplicate_utr"
    | "reused_image"
    | "amount_mismatch"
    | "wrong_payee"
    | "missing_utr"
    | "old_payment"
    | "low_confidence";
  detail: string;
};

export type DashboardEvent = {
  event: Event;
  feeUnit: "per student" | "per team";
  registrations: number;
  approved: number;
  flagged: number;
  collectedPaise: number;
  newThisWeek: number;
};

export type DashboardReviewItem = {
  submission: Submission;
  extraction: Extraction;
  flag: Flag;
  event: Event;
  timeAgo: string;
};

export type ReviewQueueRecord = {
  submission: Submission;
  extraction: Extraction;
  flag: Flag | null;
  appLabel: "GPay" | "PhonePe" | "Paytm";
};

export type DashboardOverview = {
  stats: {
    registrations: number;
    approved: number;
    flagged: number;
    collectedPaise: number;
    newThisWeek: number;
  };
  events: DashboardEvent[];
  reviewItems: DashboardReviewItem[];
};
