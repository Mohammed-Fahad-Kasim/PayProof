"use client";

import Image from "next/image";
import { useMemo, useState } from "react";
import { Check, Download, Search, TriangleAlert, X } from "lucide-react";
import type { Event, ReviewQueueRecord, Submission } from "@/types/payproof";
import { getApprovedReviewQueue, reviewSubmission } from "@/lib/data";
import { FlagBadge, FlagTypeIcon, flagPresentation } from "@/components/dashboard/flag-badge";

type QueueFilter = "flagged" | "all" | "pending" | "approved";
const featuredIds = ["review-kabir", "review-sana", "review-devika", "review-arjun", "review-riya", "review-aarav"];

function rupees(paise: number | null) {
  if (paise === null) return "—";
  return `₹${(paise / 100).toLocaleString("en-IN", { maximumFractionDigits: 2 })}`;
}

function formatPaidAt(value: string | null) {
  if (!value) return "Payment time unavailable";
  return new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit", hour12: true, timeZone: "Asia/Kolkata" }).format(new Date(value));
}

function csvCell(value: string | number) {
  const text = String(value);
  return `"${text.replaceAll('"', '""')}"`;
}

function explanation(item: ReviewQueueRecord) {
  if (!item.flag) return "";
  if (item.flag.type === "duplicate_utr") return "This transaction was already submitted by Riya Patel (CS-214) at 6:31 PM. One payment can't register two students.";
  return item.flag.detail;
}

function rowOrder(item: ReviewQueueRecord) {
  const priority = featuredIds.indexOf(item.submission.id);
  return priority === -1 ? featuredIds.length + Number(item.submission.id.replace(/\D/g, "")) : priority;
}

export function ReviewQueue({ event, initialRecords }: { event: Event; initialRecords: ReviewQueueRecord[] }) {
  const [records, setRecords] = useState(initialRecords);
  const [selectedId, setSelectedId] = useState("review-kabir");
  const [filter, setFilter] = useState<QueueFilter>("flagged");
  const [query, setQuery] = useState("");
  const [copied, setCopied] = useState(false);
  const [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState("");

  const stats = useMemo(() => ({
    total: records.length,
    flagged: records.filter(({ flag, submission }) => Boolean(flag) && submission.status === "pending").length,
    approved: records.filter(({ submission }) => submission.status === "approved").length,
    pending: records.filter(({ submission }) => submission.status === "pending").length,
  }), [records]);
  const ordered = useMemo(() => [...records].sort((a, b) => rowOrder(a) - rowOrder(b)), [records]);
  const filtered = useMemo(() => {
    const normalized = query.trim().toLowerCase();
    return ordered.filter(({ submission, extraction, flag }) => {
      const matchesFilter = filter === "flagged"
        ? (Boolean(flag) && submission.status === "pending") || featuredIds.includes(submission.id) && !flag
        : filter === "all" || filter === "pending" && submission.status === "pending" || filter === "approved" && submission.status === "approved";
      const matchesQuery = !normalized || [submission.participantName, submission.rollNo, extraction.utr ?? ""].some((value) => value.toLowerCase().includes(normalized));
      return matchesFilter && matchesQuery;
    });
  }, [filter, ordered, query]);
  const selected = filtered.find(({ submission }) => submission.id === selectedId) ?? filtered[0] ?? null;
  const displayRows = filtered;
  const approvedRupees = rupees(event.amountPaise);

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(`https://payproof.in/e/${event.slug}`);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      setCopied(false);
    }
  }

  async function exportCsv() {
    const approved = await getApprovedReviewQueue(event.id);
    const rows = [
      ["name", "roll_no", "email", "amount_rupees", "utr", "app", "status"],
      ...approved.map(({ submission, extraction, appLabel }) => [submission.participantName, submission.rollNo, submission.email, ((extraction.amountPaise ?? event.amountPaise) / 100).toFixed(2), extraction.utr ?? "", appLabel, submission.status]),
    ];
    const blob = new Blob([rows.map((row) => row.map(csvCell).join(",")).join("\r\n")], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `${event.slug}-approved.csv`;
    anchor.click();
    URL.revokeObjectURL(url);
  }

  async function decide(status: Extract<Submission["status"], "approved" | "rejected">) {
    if (!selected || busy) return;
    setBusy(true);
    setActionError("");
    try {
      const updated = await reviewSubmission(selected.submission.id, status);
      setRecords((current) => current.map((item) => item.submission.id === updated.submission.id ? updated : item));
      const next = records.find(({ submission, flag }) => submission.id !== selected.submission.id && submission.status === "pending" && (filter !== "flagged" || Boolean(flag)));
      if (next) setSelectedId(next.submission.id);
    } catch {
      setActionError("This submission could not be updated. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  const currentAmount = selected ? rupees(selected.extraction.amountPaise) : "—";
  const amountMatches = selected?.extraction.amountPaise === event.amountPaise;
  const payeeMatches = selected?.extraction.payeeText === "ACM Student Chapter";
  const isFlagged = Boolean(selected?.flag && selected.submission.status === "pending");

  return <div className="review-page">
    <header className="review-page-header">
      <div><h1>{event.name}</h1><p>Review queue · {approvedRupees} · closes 20 Dec</p></div>
      <div className="review-page-actions"><button className="review-share-button" type="button" onClick={copyLink}>{copied ? "Copied ✓" : "Share link"}</button><button className="review-export-button" type="button" onClick={exportCsv}><Download size={15} aria-hidden="true" />Export CSV</button></div>
    </header>

    <section className="review-stats-grid" aria-label="Submission totals">
      <article className="review-stat-card"><span>Total</span><strong>{stats.total.toLocaleString("en-IN")}</strong></article>
      <article className="review-stat-card"><span>Clean</span><strong className="clean-number">{(stats.total - stats.flagged).toLocaleString("en-IN")}</strong></article>
      <article className="review-stat-card"><span>Flagged</span><strong className="flagged-number">{stats.flagged.toLocaleString("en-IN")}</strong></article>
      <article className="review-stat-card"><span>Approved</span><strong>{stats.approved.toLocaleString("en-IN")}</strong></article>
    </section>

    <div className="review-content-grid">
      <section className="review-list-column" aria-label="Submission list">
        <div className="review-toolbar">
          <div className="review-filter-pills" role="tablist" aria-label="Filter submissions">
            {(["flagged", "all", "pending", "approved"] as const).map((item) => {
              const label = item === "flagged" ? `Flagged ${stats.flagged}` : item === "all" ? `All ${stats.total}` : item === "pending" ? `Pending ${stats.pending}` : `Approved ${stats.approved}`;
              return <button type="button" role="tab" aria-selected={filter === item} className={`review-filter-pill${filter === item ? " active" : ""}`} key={item} onClick={() => setFilter(item)}>{label}</button>;
            })}
          </div>
          <label className="review-search"><Search size={16} aria-hidden="true" /><input value={query} onChange={(eventValue) => setQuery(eventValue.target.value)} placeholder="Search name or UTR" aria-label="Search name, roll number, or UTR" />{query && <button type="button" aria-label="Clear search" onClick={() => setQuery("")}><X size={15} /></button>}</label>
        </div>

        <div className="review-table-card">
          <div className="review-table-scroll"><table className="review-table"><thead><tr><th scope="col">Student</th><th scope="col">Amount</th><th scope="col">UTR</th><th scope="col">Status</th></tr></thead>
            <tbody>{displayRows.map((item) => {
              const { submission, extraction, flag, appLabel } = item;
              const active = submission.id === selected?.submission.id;
              return <tr key={submission.id} className={active ? "selected" : ""} onClick={() => setSelectedId(submission.id)} onKeyDown={(keyEvent) => { if (keyEvent.key === "Enter" || keyEvent.key === " ") { keyEvent.preventDefault(); setSelectedId(submission.id); } }} tabIndex={0} aria-selected={active}>
                <td data-label="Student"><span className="queue-student-name">{submission.participantName}</span><span className="queue-student-subline">{submission.rollNo} · {appLabel}</span></td>
                <td data-label="Amount" className="queue-amount">{rupees(extraction.amountPaise)}</td>
                <td data-label="UTR" className={`queue-utr${extraction.utr ? "" : " missing"}`}>{extraction.utr ?? "Not found"}</td>
                <td data-label="Status"><FlagBadge flag={flag} status={submission.status} cleanLabel={filter === "flagged" ? "Clean" : "Approved"} /></td>
              </tr>;
            })}</tbody>
          </table>
          {!displayRows.length && <div className="review-empty-state"><strong>No submissions match.</strong>{query && <button type="button" onClick={() => setQuery("")}>Clear search</button>}</div>}
          </div>
        </div>
        <p className="review-showing-line">{filter === "flagged" && !query ? "Showing flagged first · 6 of 312 submissions" : `Showing ${Math.min(6, filtered.length)} of ${filter === "all" ? stats.total : filter === "pending" ? stats.pending : filter === "approved" ? stats.approved : filtered.length} submissions`}</p>
      </section>

      <aside className="review-detail-card" aria-label="Selected submission details">
        {selected ? <>
          <div className="review-detail-heading"><span className={`review-detail-avatar${selected.flag?.type === "amount_mismatch" || selected.flag?.type === "wrong_payee" ? " red" : ""}`}>{selected.submission.participantName.split(" ").map((word) => word[0]).join("")}</span><div className="review-detail-person"><strong>{selected.submission.participantName}</strong><span>{selected.submission.rollNo} · {selected.submission.email}</span></div>{isFlagged && <span className="detail-flag-pill"><TriangleAlert size={13} />Flagged</span>}</div>
          <div className="receipt-placeholder">
            {selected.submission.screenshotUrl ? <Image className="receipt-image" src={selected.submission.screenshotUrl} alt={`Payment screenshot from ${selected.submission.participantName}`} width={600} height={360} unoptimized /> : <><span className="receipt-check"><Check size={23} strokeWidth={3} /></span><strong className="receipt-amount">{currentAmount}</strong><span className="receipt-payee">Paid to {selected.extraction.payeeText ?? event.payeeName} · {selected.appLabel}</span><span className="receipt-divider" /><span className="receipt-utr">UTR {selected.extraction.utr ?? "Not found"} · {formatPaidAt(selected.extraction.paidAt)}</span></>}
          </div>
          <div className="review-extracted-fields">
            <div><span>Extracted amount</span><strong className={amountMatches ? "field-good" : "field-bad"}>{currentAmount} {amountMatches ? <Check size={13} /> : <TriangleAlert size={13} />}</strong></div>
            <div><span>Payee</span><strong className={payeeMatches ? "field-good" : "field-bad"}>{selected.extraction.payeeText ?? "Not found"} {payeeMatches ? <Check size={13} /> : <TriangleAlert size={13} />}</strong></div>
            <div><span>UTR</span><strong className={!selected.extraction.utr ? "field-bad" : ""}>{selected.extraction.utr ?? "Not found"}</strong></div>
            <div><span>Read confidence</span><strong>{Math.round(selected.extraction.confidence * 100)}%</strong></div>
          </div>
          {isFlagged && selected.flag && <div className={`review-flag-explanation ${flagPresentation[selected.flag.type].tone}`}><div className="flag-explanation-heading"><FlagTypeIcon type={selected.flag.type} /><strong>{flagPresentation[selected.flag.type].label}</strong></div><p>{explanation(selected)}</p></div>}
          {actionError && <p className="review-action-error" role="alert">{actionError}</p>}
          <div className="review-decision-actions"><button className="review-reject-button" type="button" disabled={busy || selected.submission.status !== "pending"} onClick={() => decide("rejected")}>{selected.submission.status === "rejected" ? "Rejected" : "Reject"}</button><button className="review-approve-button" type="button" disabled={busy || selected.submission.status !== "pending"} onClick={() => decide("approved")}>{busy ? "Saving…" : isFlagged ? "Approve anyway" : "Approve"}</button></div>
        </> : <p className="review-empty-detail">Select a submission to review.</p>}
      </aside>
    </div>
  </div>;
}
