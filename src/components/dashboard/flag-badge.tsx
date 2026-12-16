import { TriangleAlert } from "lucide-react";
import type { Flag, Submission } from "@/types/payproof";

export const flagPresentation = {
  duplicate_utr: { label: "Duplicate UTR", tone: "amber" },
  reused_image: { label: "Reused image", tone: "amber" },
  amount_mismatch: { label: "Amount mismatch", tone: "red" },
  wrong_payee: { label: "Wrong payee", tone: "red" },
  missing_utr: { label: "Missing UTR", tone: "amber" },
  old_payment: { label: "Old payment", tone: "amber" },
  low_confidence: { label: "Low confidence", tone: "amber" },
} as const;

export function FlagBadge({ flag, status, cleanLabel = "Clean" }: { flag: Flag | null; status: Submission["status"]; cleanLabel?: string }) {
  if (status === "rejected") return <span className="queue-status-badge rejected">Rejected</span>;
  if (status === "approved") return <span className="queue-status-badge approved">{flag ? "Approved" : cleanLabel}</span>;
  if (!flag) return <span className="queue-status-badge pending">Pending</span>;
  const { label, tone } = flagPresentation[flag.type];
  return <span className={`queue-status-badge ${tone}`}>{tone === "amber" && <TriangleAlert size={13} aria-hidden="true" />}{label}</span>;
}

export function FlagTypeIcon({ type }: { type: Flag["type"] }) {
  const { tone } = flagPresentation[type];
  return <TriangleAlert size={15} className={tone === "red" ? "red-flag-icon" : ""} aria-hidden="true" />;
}
