import type { Flag } from "@/types/payproof";

export type EvaluateSubmissionFlagParams = {
  submissionId: string;
  event: {
    amount_paise: number;
    payee_name: string;
    upi_id: string;
    created_at: string;
  };
  extraction: {
    utr: string | null;
    amountPaise: number | null;
    payeeText: string | null;
    paidAt: string | null;
    confidence: number;
  };
  imageHash: string;
  existingUtrMatch: boolean;
  existingUtrDetail?: string | null;
  existingImageMatch: { submissionId: string; distance: number } | null;
};

const THIRTY_DAYS_MS = 30 * 24 * 60 * 60 * 1000;

function formatRupees(paise: number): string {
  const rupees = paise / 100;
  return `₹${Number.isInteger(rupees) ? rupees : rupees.toFixed(2)}`;
}

export function normalizePayeeText(value: string): string {
  return value.toLowerCase().replace(/[^a-z0-9]/g, "");
}

export function doesPayeeMatch(
  payeeText: string | null | undefined,
  event: { payeeName: string; upiId: string }
): boolean {
  if (!payeeText) return false;
  const normalizedPayee = normalizePayeeText(payeeText);
  if (!normalizedPayee) return false;

  const upiHandle = event.upiId.split("@")[0] ?? "";
  const targets = [
    normalizePayeeText(event.payeeName),
    normalizePayeeText(event.upiId),
    normalizePayeeText(upiHandle),
  ].filter((target) => target.length > 0);

  if (targets.length === 0) return true;

  return targets.some(
    (target) =>
      normalizedPayee.includes(target) ||
      (normalizedPayee.length >= 3 && target.includes(normalizedPayee))
  );
}

export function evaluateSubmissionFlag(
  params: EvaluateSubmissionFlagParams
): { type: Flag["type"]; detail: string } | null {
  const { event, extraction, existingUtrMatch, existingUtrDetail, existingImageMatch } = params;

  if (extraction.utr && existingUtrMatch) {
    return {
      type: "duplicate_utr",
      detail:
        existingUtrDetail ||
        `UTR ${extraction.utr} was already used in another submission.`,
    };
  }

  if (existingImageMatch) {
    return {
      type: "reused_image",
      detail: `Screenshot matches an earlier submission (dHash distance ${existingImageMatch.distance}).`,
    };
  }

  if (extraction.amountPaise !== null && extraction.amountPaise !== event.amount_paise) {
    return {
      type: "amount_mismatch",
      detail: `Expected ${formatRupees(event.amount_paise)}, but screenshot shows ${formatRupees(extraction.amountPaise)}.`,
    };
  }

  if (extraction.payeeText) {
    const matchesExpectedPayee = doesPayeeMatch(extraction.payeeText, {
      payeeName: event.payee_name,
      upiId: event.upi_id,
    });

    if (!matchesExpectedPayee) {
      return {
        type: "wrong_payee",
        detail: `Paid to "${extraction.payeeText}" instead of "${event.payee_name}".`,
      };
    }
  }

  if (!extraction.utr || !extraction.utr.trim()) {
    return {
      type: "missing_utr",
      detail: "Could not read a valid 12-digit UTR from this screenshot.",
    };
  }

  if (extraction.paidAt) {
    const paidTime = Date.parse(extraction.paidAt);
    if (!Number.isNaN(paidTime)) {
      const eventCreatedTime = Date.parse(event.created_at);
      const olderThanEvent = !Number.isNaN(eventCreatedTime) && paidTime < eventCreatedTime;
      const olderThanThirtyDays = paidTime < Date.now() - THIRTY_DAYS_MS;

      if (olderThanEvent || olderThanThirtyDays) {
        return {
          type: "old_payment",
          detail: `Payment date (${extraction.paidAt}) appears older than the event.`,
        };
      }
    }
  }

  if (extraction.confidence < 0.7) {
    return {
      type: "low_confidence",
      detail: `Low extraction confidence (${Math.round(extraction.confidence * 100)}%). Manual check recommended.`,
    };
  }

  return null;
}
