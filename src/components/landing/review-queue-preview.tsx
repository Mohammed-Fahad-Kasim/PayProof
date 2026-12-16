import { ArrowRight, Check, TriangleAlert } from "lucide-react";
import { landingSubmissions } from "@/lib/mock/landing";
import Link from "next/link";

const statusText = {
  clean: "Clean",
  duplicate: "Duplicate UTR",
  mismatch: "Amount mismatch",
} as const;

export function ReviewQueuePreview() {
  return (
    <section className="preview-card" aria-label="Example review queue">
      <div className="preview-header">
        <div>
          <h2 className="preview-title">ACM Web Dev Workshop</h2>
          <p className="preview-subtitle">Review queue · 312 registrations</p>
        </div>
        <span className="status-pill flag-count"><TriangleAlert size={13} aria-hidden="true" />5 flagged</span>
      </div>
      {landingSubmissions.map((submission) => (
        <article className="submission-row" key={submission.name}>
          <span className={`avatar avatar-${submission.status === "clean" ? "green" : submission.status === "duplicate" ? "amber" : "red"}`} aria-hidden="true">
            {submission.initials}
          </span>
          <div className="student-info">
            <p className="student-name">{submission.name}</p>
            <p className="student-detail">UTR {submission.utr} · {submission.app}</p>
          </div>
          <span className="amount">₹{submission.amount}</span>
          <span className={`status-pill status-${submission.status}`}>
            {submission.status === "clean" ? <Check size={13} strokeWidth={3} aria-hidden="true" /> : submission.status === "duplicate" ? <TriangleAlert size={13} aria-hidden="true" /> : null}
            {statusText[submission.status]}
          </span>
        </article>
      ))}
      <div className="preview-footer">
        <span><strong>307 clean</strong> · 5 need review</span>
        <Link className="text-link" href="/dashboard">Export approved CSV <ArrowRight size={14} aria-hidden="true" /></Link>
      </div>
    </section>
  );
}
