"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { Check, Download, Search, Settings2, Trash2, TriangleAlert, X } from "lucide-react";
import type { Event, ReviewQueueRecord, Submission } from "@/types/payproof";
import { deleteEvent, reviewSubmission, updateEvent } from "@/lib/data";
import { doesPayeeMatch } from "@/lib/flags";
import { formatEventDeadline, getInitials, toDateTimeLocalValue } from "@/lib/utils";
import { FlagBadge, FlagTypeIcon, flagPresentation } from "@/components/dashboard/flag-badge";

type QueueFilter = "flagged" | "all" | "pending" | "approved";

function rupees(paise: number | null) {
  if (paise === null) return "—";
  return `₹${(paise / 100).toLocaleString("en-IN", { maximumFractionDigits: 2 })}`;
}

function formatPaidAt(value: string | null) {
  if (!value) return "Payment time unavailable";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Payment time unavailable";
  return new Intl.DateTimeFormat("en-IN", {
    day: "numeric",
    month: "short",
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
    timeZone: "Asia/Kolkata",
  }).format(date);
}

function explanation(item: ReviewQueueRecord) {
  if (!item.flag) return "";
  return item.flag.detail;
}

function compareQueueRows(a: ReviewQueueRecord, b: ReviewQueueRecord): number {
  const rank = (item: ReviewQueueRecord) => {
    if (item.submission.status === "pending" && item.flag) return 0;
    if (item.submission.status === "pending") return 1;
    if (item.submission.status === "approved") return 2;
    return 3;
  };

  const rankDiff = rank(a) - rank(b);
  if (rankDiff !== 0) return rankDiff;

  const aTime = Date.parse(a.submission.createdAt);
  const bTime = Date.parse(b.submission.createdAt);
  if (!Number.isNaN(aTime) && !Number.isNaN(bTime)) {
    return bTime - aTime;
  }
  return 0;
}

export function ReviewQueue({
  event: initialEvent,
  initialRecords,
}: {
  event: Event;
  initialRecords: ReviewQueueRecord[];
}) {
  const router = useRouter();
  const [event, setEvent] = useState(initialEvent);
  const [records, setRecords] = useState(initialRecords);

  const initialOrdered = useMemo(
    () => [...initialRecords].sort(compareQueueRows),
    [initialRecords]
  );
  const [selectedId, setSelectedId] = useState(initialOrdered[0]?.submission.id ?? "");
  const [filter, setFilter] = useState<QueueFilter>(() => {
    const hasFlaggedPending = initialRecords.some(
      ({ flag, submission }) => Boolean(flag) && submission.status === "pending"
    );
    return hasFlaggedPending ? "flagged" : "all";
  });
  const [query, setQuery] = useState("");
  const [copied, setCopied] = useState(false);
  const [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState("");

  const [manageOpen, setManageOpen] = useState(false);
  const [editName, setEditName] = useState(event.name);
  const [editFee, setEditFee] = useState(String(event.amountPaise / 100));
  const [editUpiId, setEditUpiId] = useState(event.upiId);
  const [editPayeeName, setEditPayeeName] = useState(event.payeeName);
  const [editDeadline, setEditDeadline] = useState(toDateTimeLocalValue(event.deadline));
  const [manageBusy, setManageBusy] = useState(false);
  const [manageMessage, setManageMessage] = useState("");

  const stats = useMemo(
    () => ({
      total: records.length,
      flagged: records.filter(({ flag, submission }) => Boolean(flag) && submission.status === "pending").length,
      approved: records.filter(({ submission }) => submission.status === "approved").length,
      pending: records.filter(({ submission }) => submission.status === "pending").length,
    }),
    [records]
  );

  const ordered = useMemo(() => [...records].sort(compareQueueRows), [records]);

  const filtered = useMemo(() => {
    const normalized = query.trim().toLowerCase();
    return ordered.filter(({ submission, extraction, flag }) => {
      const matchesFilter =
        filter === "flagged"
          ? Boolean(flag) && submission.status === "pending"
          : filter === "all" ||
            (filter === "pending" && submission.status === "pending") ||
            (filter === "approved" && submission.status === "approved");
      const matchesQuery =
        !normalized ||
        [submission.participantName, submission.rollNo, extraction.utr ?? ""].some((value) =>
          value.toLowerCase().includes(normalized)
        );
      return matchesFilter && matchesQuery;
    });
  }, [filter, ordered, query]);

  const selected = filtered.find(({ submission }) => submission.id === selectedId) ?? filtered[0] ?? null;
  const displayRows = filtered;
  const approvedRupees = rupees(event.amountPaise);
  const filterTotal =
    filter === "all"
      ? stats.total
      : filter === "pending"
        ? stats.pending
        : filter === "approved"
          ? stats.approved
          : stats.flagged;

  async function copyLink() {
    const origin =
      process.env.NEXT_PUBLIC_APP_URL?.trim().replace(/\/+$/, "") || window.location.origin;
    try {
      await navigator.clipboard.writeText(`${origin}/e/${event.slug}`);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      setCopied(false);
    }
  }

  async function exportCsv() {
    setActionError("");
    try {
      const response = await fetch(`/api/events/${event.id}/export`);
      if (!response.ok) {
        const payload = (await response.json().catch(() => null)) as { error?: string } | null;
        throw new Error(payload?.error || "Could not export CSV. Please try again.");
      }
      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = `${event.slug}-approved.csv`;
      anchor.click();
      URL.revokeObjectURL(url);
    } catch (error) {
      setActionError(error instanceof Error ? error.message : "Could not export CSV. Please try again.");
    }
  }

  async function decide(status: Extract<Submission["status"], "approved" | "rejected">) {
    if (!selected || busy) return;
    setBusy(true);
    setActionError("");
    try {
      const updated = await reviewSubmission(selected.submission.id, status);
      setRecords((current) =>
        current.map((item) => (item.submission.id === updated.submission.id ? updated : item))
      );
      const next = ordered.find(
        ({ submission, flag }) =>
          submission.id !== selected.submission.id &&
          submission.status === "pending" &&
          (filter !== "flagged" || Boolean(flag))
      );
      if (next) setSelectedId(next.submission.id);
    } catch {
      setActionError("This submission could not be updated. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  async function handleSaveEvent(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setManageBusy(true);
    setManageMessage("");
    setActionError("");
    try {
      const parsedFee = Number(editFee);
      if (!Number.isInteger(parsedFee) || parsedFee <= 0) {
        throw new Error("Fee must be a positive whole number of rupees.");
      }
      const deadlineDate = new Date(editDeadline);
      if (Number.isNaN(deadlineDate.getTime())) {
        throw new Error("Choose a valid deadline date and time.");
      }
      const updated = await updateEvent(event.id, {
        name: editName.trim(),
        amountPaise: parsedFee * 100,
        upiId: editUpiId.trim(),
        payeeName: editPayeeName.trim(),
        deadline: deadlineDate.toISOString(),
      });
      setEvent(updated);
      setManageMessage("Event details updated.");
      router.refresh();
    } catch (error) {
      setActionError(error instanceof Error ? error.message : "Could not update event.");
    } finally {
      setManageBusy(false);
    }
  }

  async function handleCloseNow() {
    setManageBusy(true);
    setManageMessage("");
    setActionError("");
    try {
      const closedIso = new Date(Date.now() - 60_000).toISOString();
      const updated = await updateEvent(event.id, { deadline: closedIso });
      setEvent(updated);
      setEditDeadline(toDateTimeLocalValue(updated.deadline));
      setManageMessage("Registrations are now closed.");
      router.refresh();
    } catch (error) {
      setActionError(error instanceof Error ? error.message : "Could not close event.");
    } finally {
      setManageBusy(false);
    }
  }

  async function handleDeleteEvent() {
    const confirmed = window.confirm(
      `Delete "${event.name}" and all its submissions? This cannot be undone.`
    );
    if (!confirmed) return;
    setManageBusy(true);
    setActionError("");
    try {
      await deleteEvent(event.id);
      router.push("/dashboard");
      router.refresh();
    } catch (error) {
      setActionError(error instanceof Error ? error.message : "Could not delete event.");
      setManageBusy(false);
    }
  }

  const currentAmount = selected ? rupees(selected.extraction.amountPaise) : "—";
  const amountMatches = selected?.extraction.amountPaise === event.amountPaise;
  const payeeMatches = doesPayeeMatch(selected?.extraction.payeeText, event);
  const isFlagged = Boolean(selected?.flag && selected.submission.status === "pending");

  return (
    <div className="review-page">
      <header className="review-page-header">
        <div>
          <h1>{event.name}</h1>
          <p>
            Review queue · {approvedRupees} · closes {formatEventDeadline(event.deadline, true)}
          </p>
        </div>
        <div className="review-page-actions">
          <button
            className="review-share-button"
            type="button"
            onClick={() => setManageOpen((current) => !current)}
          >
            <Settings2 size={15} aria-hidden="true" />
            Manage
          </button>
          <button className="review-share-button" type="button" onClick={copyLink}>
            {copied ? "Copied ✓" : "Share link"}
          </button>
          <button className="review-export-button" type="button" onClick={exportCsv}>
            <Download size={15} aria-hidden="true" />
            Export CSV
          </button>
        </div>
      </header>

      {manageOpen && (
        <section
          className="create-form-card"
          aria-label="Manage event settings"
          style={{ marginBottom: "1.25rem", padding: "1.25rem" }}
        >
          <form className="create-event-fields" onSubmit={handleSaveEvent}>
            <div className="create-field-grid">
              <div className="create-field">
                <label htmlFor="manage-event-name">Event name</label>
                <input
                  id="manage-event-name"
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                />
              </div>
              <div className="create-field">
                <label htmlFor="manage-event-fee">Fee (₹)</label>
                <input
                  id="manage-event-fee"
                  type="number"
                  min={1}
                  value={editFee}
                  onChange={(e) => setEditFee(e.target.value)}
                />
              </div>
            </div>
            <div className="create-field-grid">
              <div className="create-field">
                <label htmlFor="manage-event-upi">UPI ID</label>
                <input
                  id="manage-event-upi"
                  value={editUpiId}
                  onChange={(e) => setEditUpiId(e.target.value)}
                />
              </div>
              <div className="create-field">
                <label htmlFor="manage-event-payee">Payee name</label>
                <input
                  id="manage-event-payee"
                  value={editPayeeName}
                  onChange={(e) => setEditPayeeName(e.target.value)}
                />
              </div>
            </div>
            <div className="create-field">
              <label htmlFor="manage-event-deadline">Deadline (local time)</label>
              <input
                id="manage-event-deadline"
                type="datetime-local"
                value={editDeadline}
                onChange={(e) => setEditDeadline(e.target.value)}
              />
            </div>
            {manageMessage && (
              <p className="create-field-help" role="status" style={{ color: "#15803d" }}>
                {manageMessage}
              </p>
            )}
            <div
              className="create-event-actions"
              style={{ justifyContent: "space-between", flexWrap: "wrap", gap: "0.75rem" }}
            >
              <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap" }}>
                <button
                  type="button"
                  className="create-cancel-button"
                  disabled={manageBusy}
                  onClick={() => void handleCloseNow()}
                >
                  Close registrations now
                </button>
                <button
                  type="button"
                  className="review-reject-button"
                  disabled={manageBusy}
                  onClick={() => void handleDeleteEvent()}
                >
                  <Trash2 size={14} aria-hidden="true" style={{ marginRight: "0.35rem", display: "inline" }} />
                  Delete event
                </button>
              </div>
              <div style={{ display: "flex", gap: "0.5rem" }}>
                <button
                  type="button"
                  className="create-cancel-button"
                  onClick={() => setManageOpen(false)}
                >
                  Done
                </button>
                <button type="submit" className="create-submit-button" disabled={manageBusy}>
                  {manageBusy ? "Saving…" : "Save changes"}
                </button>
              </div>
            </div>
          </form>
        </section>
      )}

      <section className="review-stats-grid" aria-label="Submission totals">
        <article className="review-stat-card">
          <span>Total</span>
          <strong>{stats.total.toLocaleString("en-IN")}</strong>
        </article>
        <article className="review-stat-card">
          <span>Clean</span>
          <strong className="clean-number">{(stats.total - stats.flagged).toLocaleString("en-IN")}</strong>
        </article>
        <article className="review-stat-card">
          <span>Flagged</span>
          <strong className="flagged-number">{stats.flagged.toLocaleString("en-IN")}</strong>
        </article>
        <article className="review-stat-card">
          <span>Approved</span>
          <strong>{stats.approved.toLocaleString("en-IN")}</strong>
        </article>
      </section>

      <div className="review-content-grid">
        <section className="review-list-column" aria-label="Submission list">
          <div className="review-toolbar">
            <div className="review-filter-pills" role="tablist" aria-label="Filter submissions">
              {(["flagged", "all", "pending", "approved"] as const).map((item) => {
                const label =
                  item === "flagged"
                    ? `Flagged ${stats.flagged}`
                    : item === "all"
                      ? `All ${stats.total}`
                      : item === "pending"
                        ? `Pending ${stats.pending}`
                        : `Approved ${stats.approved}`;
                return (
                  <button
                    type="button"
                    role="tab"
                    aria-selected={filter === item}
                    className={`review-filter-pill${filter === item ? " active" : ""}`}
                    key={item}
                    onClick={() => setFilter(item)}
                  >
                    {label}
                  </button>
                );
              })}
            </div>
            <label className="review-search">
              <Search size={16} aria-hidden="true" />
              <input
                value={query}
                onChange={(eventValue) => setQuery(eventValue.target.value)}
                placeholder="Search name or UTR"
                aria-label="Search name, roll number, or UTR"
              />
              {query && (
                <button type="button" aria-label="Clear search" onClick={() => setQuery("")}>
                  <X size={15} />
                </button>
              )}
            </label>
          </div>

          <div className="review-table-card">
            <div className="review-table-scroll">
              <table className="review-table">
                <thead>
                  <tr>
                    <th scope="col">Student</th>
                    <th scope="col">Amount</th>
                    <th scope="col">UTR</th>
                    <th scope="col">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {displayRows.map((item) => {
                    const { submission, extraction, flag, appLabel } = item;
                    const active = submission.id === selected?.submission.id;
                    return (
                      <tr
                        key={submission.id}
                        className={active ? "selected" : ""}
                        onClick={() => setSelectedId(submission.id)}
                        onKeyDown={(keyEvent) => {
                          if (keyEvent.key === "Enter" || keyEvent.key === " ") {
                            keyEvent.preventDefault();
                            setSelectedId(submission.id);
                          }
                        }}
                        tabIndex={0}
                        aria-selected={active}
                      >
                        <td data-label="Student">
                          <span className="queue-student-name">{submission.participantName}</span>
                          <span className="queue-student-subline">
                            {submission.rollNo} · {appLabel}
                          </span>
                        </td>
                        <td data-label="Amount" className="queue-amount">
                          {rupees(extraction.amountPaise)}
                        </td>
                        <td data-label="UTR" className={`queue-utr${extraction.utr ? "" : " missing"}`}>
                          {extraction.utr ?? "Not found"}
                        </td>
                        <td data-label="Status">
                          <FlagBadge
                            flag={flag}
                            status={submission.status}
                            cleanLabel={filter === "flagged" ? "Clean" : "Approved"}
                          />
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
              {!displayRows.length && (
                <div className="review-empty-state">
                  <strong>
                    {stats.total === 0 ? "No submissions yet." : "No submissions match."}
                  </strong>
                  {query && (
                    <button type="button" onClick={() => setQuery("")}>
                      Clear search
                    </button>
                  )}
                </div>
              )}
            </div>
          </div>
          <p className="review-showing-line">
            {filter === "flagged" && !query
              ? `Showing flagged first · ${displayRows.length} of ${stats.total} submissions`
              : `Showing ${displayRows.length} of ${filterTotal} submissions`}
          </p>
        </section>

        <aside className="review-detail-card" aria-label="Selected submission details">
          {selected ? (
            <>
              <div className="review-detail-heading">
                <span
                  className={`review-detail-avatar${
                    selected.flag?.type === "amount_mismatch" || selected.flag?.type === "wrong_payee"
                      ? " red"
                      : ""
                  }`}
                >
                  {getInitials(selected.submission.participantName)}
                </span>
                <div className="review-detail-person">
                  <strong>{selected.submission.participantName}</strong>
                  <span>
                    {selected.submission.rollNo} · {selected.submission.email}
                  </span>
                </div>
                {isFlagged && (
                  <span className="detail-flag-pill">
                    <TriangleAlert size={13} />
                    Flagged
                  </span>
                )}
              </div>
              <div className="receipt-placeholder">
                {selected.submission.screenshotUrl ? (
                  <Image
                    className="receipt-image"
                    src={selected.submission.screenshotUrl}
                    alt={`Payment screenshot from ${selected.submission.participantName}`}
                    width={600}
                    height={360}
                    unoptimized
                  />
                ) : (
                  <>
                    <span className="receipt-check">
                      <Check size={23} strokeWidth={3} />
                    </span>
                    <strong className="receipt-amount">{currentAmount}</strong>
                    <span className="receipt-payee">
                      Paid to {selected.extraction.payeeText ?? "Not found"} · {selected.appLabel}
                    </span>
                    <span className="receipt-divider" />
                    <span className="receipt-utr">
                      UTR {selected.extraction.utr ?? "Not found"} · {formatPaidAt(selected.extraction.paidAt)}
                    </span>
                  </>
                )}
              </div>
              <div className="review-extracted-fields">
                <div>
                  <span>Extracted amount</span>
                  <strong className={amountMatches ? "field-good" : "field-bad"}>
                    {currentAmount} {amountMatches ? <Check size={13} /> : <TriangleAlert size={13} />}
                  </strong>
                </div>
                <div>
                  <span>Payee</span>
                  <strong className={payeeMatches ? "field-good" : "field-bad"}>
                    {selected.extraction.payeeText ?? "Not found"}{" "}
                    {payeeMatches ? <Check size={13} /> : <TriangleAlert size={13} />}
                  </strong>
                </div>
                <div>
                  <span>UTR</span>
                  <strong className={!selected.extraction.utr ? "field-bad" : ""}>
                    {selected.extraction.utr ?? "Not found"}
                  </strong>
                </div>
                <div>
                  <span>Read confidence</span>
                  <strong>{Math.round(selected.extraction.confidence * 100)}%</strong>
                </div>
              </div>
              {isFlagged && selected.flag && (
                <div className={`review-flag-explanation ${flagPresentation[selected.flag.type].tone}`}>
                  <div className="flag-explanation-heading">
                    <FlagTypeIcon type={selected.flag.type} />
                    <strong>{flagPresentation[selected.flag.type].label}</strong>
                  </div>
                  <p>{explanation(selected)}</p>
                </div>
              )}
              {actionError && (
                <p className="review-action-error" role="alert">
                  {actionError}
                </p>
              )}
              <div className="review-decision-actions">
                <button
                  className="review-reject-button"
                  type="button"
                  disabled={busy || selected.submission.status !== "pending"}
                  onClick={() => decide("rejected")}
                >
                  {selected.submission.status === "rejected" ? "Rejected" : "Reject"}
                </button>
                <button
                  className="review-approve-button"
                  type="button"
                  disabled={busy || selected.submission.status !== "pending"}
                  onClick={() => decide("approved")}
                >
                  {busy ? "Saving…" : isFlagged ? "Approve anyway" : "Approve"}
                </button>
              </div>
            </>
          ) : (
            <p className="review-empty-detail">Select a submission to review.</p>
          )}
        </aside>
      </div>
    </div>
  );
}
