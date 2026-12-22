import Link from "next/link";
import { ArrowRight, TriangleAlert } from "lucide-react";
import type { DashboardReviewItem } from "@/types/payproof";

type NeedsReviewCardProps = { items: DashboardReviewItem[] };

function flagLabel(type: DashboardReviewItem["flag"]["type"]) {
  const labels = {
    duplicate_utr: "Duplicate UTR",
    reused_image: "Reused image",
    amount_mismatch: "Amount mismatch",
    wrong_payee: "Wrong payee",
    missing_utr: "Missing UTR",
    old_payment: "Old payment",
    low_confidence: "Low confidence",
  };
  return labels[type];
}

export function NeedsReviewCard({ items }: NeedsReviewCardProps) {
  if (items.length === 0) {
    return null;
  }

  const firstEventId = items[0].event.id;

  return (
    <section className="needs-review-card" aria-labelledby="needs-review-title">
      <div className="needs-review-header">
        <h2 id="needs-review-title">Needs your review</h2>
        <Link href={`/dashboard/${firstEventId}`} className="open-queue-link">Open review queue <ArrowRight size={14} aria-hidden="true" /></Link>
      </div>
      <div className="review-list">
        {items.map(({ submission, event, flag, timeAgo }) => {
          const isMismatch = flag.type === "amount_mismatch";
          return (
            <Link className="review-list-row" href={`/dashboard/${event.id}`} key={submission.id}>
              <span className={`review-avatar ${isMismatch ? "pink" : "amber"}`} aria-hidden="true">{submission.participantName.split(" ").map((part) => part[0]).join("")}</span>
              <span className="review-person">
                <span className="review-person-line"><strong>{submission.participantName}</strong><span> · {event.name.split(" — ")[0]}</span></span>
              </span>
              <span className={`review-flag ${isMismatch ? "red" : "amber"}`}>
                {!isMismatch && <TriangleAlert size={13} aria-hidden="true" />}{flagLabel(flag.type)}
              </span>
              <span className="review-time">{timeAgo}</span>
            </Link>
          );
        })}
      </div>
    </section>
  );
}
