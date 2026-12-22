"use client";

import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import Image from "next/image";
import QRCode from "qrcode";
import { Check, ExternalLink, FileImage, LoaderCircle, Upload, X } from "lucide-react";
import type { Event } from "@/types/payproof";
import { submitRegistration } from "@/lib/data";

type FieldErrors = Partial<Record<"name" | "rollNo" | "email" | "screenshot", string>>;

const MAX_SCREENSHOT_BYTES = 5 * 1024 * 1024;
const ALLOWED_MIME_TYPES = ["image/png", "image/jpeg", "image/webp"];

export function RegistrationForm({ event }: { event: Event }) {
  const [name, setName] = useState("");
  const [rollNo, setRollNo] = useState("");
  const [email, setEmail] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [qrDataUrl, setQrDataUrl] = useState<string | null>(null);
  const [fileError, setFileError] = useState("");
  const [errors, setErrors] = useState<FieldErrors>({});
  const [copied, setCopied] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const amount = new Intl.NumberFormat("en-IN").format(event.amountPaise / 100);
  const amountQuery = (event.amountPaise / 100).toFixed(2);
  const upiDeepLink = useMemo(() => {
    const params = new URLSearchParams({
      pa: event.upiId,
      pn: event.payeeName,
      am: amountQuery,
      cu: "INR",
      tn: event.name,
    });
    return `upi://pay?${params.toString()}`;
  }, [amountQuery, event.name, event.payeeName, event.upiId]);

  useEffect(() => {
    let active = true;
    QRCode.toDataURL(upiDeepLink, { width: 168, margin: 1 })
      .then((url) => {
        if (active) setQrDataUrl(url);
      })
      .catch(() => {
        if (active) setQrDataUrl(null);
      });
    return () => {
      active = false;
    };
  }, [upiDeepLink]);

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  function selectFile(candidate?: File) {
    if (!candidate) return;
    const extensionOk = /\.(png|jpe?g|webp)$/i.test(candidate.name);
    const mimeOk = ALLOWED_MIME_TYPES.includes(candidate.type);
    if (!(extensionOk && mimeOk)) {
      setFileError("Please choose a PNG, JPG/JPEG, or WebP image.");
      setFile(null);
      if (previewUrl) URL.revokeObjectURL(previewUrl);
      setPreviewUrl(null);
      return;
    }
    if (candidate.size >= MAX_SCREENSHOT_BYTES) {
      setFileError("Your image must be smaller than 5 MB.");
      setFile(null);
      if (previewUrl) URL.revokeObjectURL(previewUrl);
      setPreviewUrl(null);
      return;
    }
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setFile(candidate);
    setFileError("");
    setErrors((current) => ({ ...current, screenshot: undefined }));
    setPreviewUrl(URL.createObjectURL(candidate));
  }

  function removeFile() {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setPreviewUrl(null);
    setFile(null);
    setFileError("");
    if (inputRef.current) inputRef.current.value = "";
  }

  async function copyUpi() {
    try {
      await navigator.clipboard.writeText(event.upiId);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      setCopied(false);
    }
  }

  async function handleSubmit(formEvent: FormEvent<HTMLFormElement>) {
    formEvent.preventDefault();
    const nextErrors: FieldErrors = {};
    if (!name.trim()) nextErrors.name = "Please enter your full name.";
    if (!rollNo.trim()) nextErrors.rollNo = "Please enter your roll number.";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      nextErrors.email = "Enter a valid email address.";
    }
    if (!file) nextErrors.screenshot = "Please upload your payment screenshot.";
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length || !file) return;
    setSubmitting(true);
    try {
      await submitRegistration({
        eventId: event.id,
        participantName: name.trim(),
        rollNo: rollNo.trim(),
        email: email.trim(),
        screenshotName: file.name,
        screenshotSize: file.size,
        screenshotFile: file,
      });
      setSubmitted(true);
    } catch (error) {
      setErrors((current) => ({
        ...current,
        screenshot:
          error instanceof Error ? error.message : "Could not submit registration. Please try again.",
      }));
    } finally {
      setSubmitting(false);
    }
  }

  if (submitted) {
    return (
      <section className="registration-success" aria-live="polite">
        <span className="registration-success-icon">
          <Check size={27} strokeWidth={3} />
        </span>
        <h2>Registration submitted</h2>
        <p>
          Your payment screenshot has been received and will be reviewed by the organiser.
        </p>
        <div className="registration-summary">
          <strong>{event.name}</strong>
          <span>
            {name} · {rollNo}
          </span>
        </div>
      </section>
    );
  }

  return (
    <>
      <section className="upi-payment-panel" aria-label="Payment details">
        <p className="upi-panel-label">Pay via UPI</p>
        <p className="upi-amount">₹{amount}</p>
        <div className="upi-account">
          <div className="upi-account-copy">
            <strong>{event.upiId}</strong>
            <span>{event.payeeName}</span>
          </div>
          <button className="upi-copy-button" type="button" onClick={copyUpi}>
            {copied ? "Copied ✓" : "Copy"}
          </button>
        </div>
        <div
          style={{
            marginTop: "0.9rem",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: "1rem",
            flexWrap: "wrap",
          }}
        >
          {qrDataUrl && (
            <Image
              src={qrDataUrl}
              alt={`UPI QR code for ${event.payeeName}`}
              width={92}
              height={92}
              unoptimized
              style={{
                borderRadius: "8px",
                border: "1px solid rgba(15, 23, 42, 0.1)",
                background: "#ffffff",
                padding: "4px",
              }}
            />
          )}
          <a
            href={upiDeepLink}
            className="upi-copy-button"
            style={{ display: "inline-flex", alignItems: "center", gap: "0.4rem", textDecoration: "none" }}
          >
            <ExternalLink size={14} aria-hidden="true" />
            Open UPI app
          </a>
        </div>
      </section>

      <form className="public-registration-form" noValidate onSubmit={handleSubmit}>
        <div className="registration-field">
          <label htmlFor="student-name">Full name</label>
          <input
            id="student-name"
            name="name"
            autoComplete="name"
            placeholder="Your full name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            aria-invalid={Boolean(errors.name)}
          />
          {errors.name && <p className="registration-field-error">{errors.name}</p>}
        </div>
        <div className="registration-field-grid">
          <div className="registration-field">
            <label htmlFor="student-roll">Roll number</label>
            <input
              id="student-roll"
              name="rollNo"
              placeholder="e.g. CS-214"
              value={rollNo}
              onChange={(e) => setRollNo(e.target.value)}
              aria-invalid={Boolean(errors.rollNo)}
            />
            {errors.rollNo && <p className="registration-field-error">{errors.rollNo}</p>}
          </div>
          <div className="registration-field">
            <label htmlFor="student-email">Email</label>
            <input
              id="student-email"
              name="email"
              type="email"
              autoComplete="email"
              placeholder="you@college.edu"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              aria-invalid={Boolean(errors.email)}
            />
            {errors.email && <p className="registration-field-error">{errors.email}</p>}
          </div>
        </div>
        <div className="registration-field">
          <label htmlFor="payment-screenshot">Payment screenshot</label>
          <label
            className="registration-dropzone"
            htmlFor="payment-screenshot"
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault();
              selectFile(e.dataTransfer.files[0]);
            }}
          >
            <Upload size={23} strokeWidth={2.3} aria-hidden="true" />
            <strong>Upload screenshot</strong>
            <span>GPay, PhonePe or Paytm · PNG, JPG or WebP (max 5 MB)</span>
          </label>
          <input
            ref={inputRef}
            className="registration-file-input"
            id="payment-screenshot"
            name="screenshot"
            type="file"
            accept="image/png,image/jpeg,image/webp,.png,.jpg,.jpeg,.webp"
            onChange={(e) => selectFile(e.target.files?.[0])}
            aria-invalid={Boolean(errors.screenshot || fileError)}
            aria-describedby={errors.screenshot || fileError ? "screenshot-error" : undefined}
          />
          {file && (
            <div className="registration-selected-file">
              {previewUrl ? (
                <Image
                  className="registration-file-preview"
                  src={previewUrl}
                  alt="Selected payment screenshot preview"
                  width={38}
                  height={44}
                  unoptimized
                />
              ) : (
                <span className="registration-file-icon">
                  <FileImage size={21} aria-hidden="true" />
                </span>
              )}
              <span className="registration-file-copy">
                <strong>{file.name}</strong>
                <span>{(file.size / 1024).toFixed(0)} KB · Ready to upload</span>
              </span>
              <span className="file-ready-pill">
                <Check size={12} aria-hidden="true" /> Ready
              </span>
              <button
                type="button"
                className="remove-registration-file"
                aria-label="Remove selected screenshot"
                onClick={removeFile}
              >
                <X size={17} />
              </button>
            </div>
          )}
          {(errors.screenshot || fileError) && (
            <p className="registration-field-error" id="screenshot-error">
              {fileError || errors.screenshot}
            </p>
          )}
        </div>
        <button className="registration-submit" type="submit" disabled={submitting}>
          {submitting && (
            <LoaderCircle size={18} className="registration-spinner" aria-hidden="true" />
          )}
          {submitting ? "Submitting…" : "Submit registration"}
        </button>
      </form>
      <p className="registration-privacy-note">
        Your screenshot is only used to confirm this payment for the organiser.
      </p>
    </>
  );
}
