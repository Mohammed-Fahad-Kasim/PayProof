"use client";

import { useRef, useState, type FormEvent } from "react";
import Image from "next/image";
import { Check, FileImage, LoaderCircle, Upload, X } from "lucide-react";
import type { Event } from "@/types/payproof";
import { submitRegistration } from "@/lib/data";

type FieldErrors = Partial<Record<"name" | "rollNo" | "email" | "screenshot", string>>;

export function RegistrationForm({ event }: { event: Event }) {
  const [name, setName] = useState("Riya Patel");
  const [rollNo, setRollNo] = useState("CS-214");
  const [email, setEmail] = useState("riya@cs.edu");
  const [file, setFile] = useState<File | null>(null);
  const [showFileRow, setShowFileRow] = useState(true);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [fileError, setFileError] = useState("");
  const [errors, setErrors] = useState<FieldErrors>({});
  const [copied, setCopied] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const amount = new Intl.NumberFormat("en-IN").format(event.amountPaise / 100);

  function selectFile(candidate?: File) {
    if (!candidate) return;
    const extensionOk = /\.(png|jpe?g)$/i.test(candidate.name);
    const mimeOk = ["image/png", "image/jpeg"].includes(candidate.type);
    if (!(extensionOk && mimeOk)) {
      setFileError("Please choose a PNG or JPG/JPEG image.");
      setFile(null);
      setShowFileRow(false);
      setPreviewUrl(null);
      return;
    }
    if (candidate.size >= 10 * 1024 * 1024) {
      setFileError("Your image must be smaller than 10 MB.");
      setFile(null);
      setShowFileRow(false);
      setPreviewUrl(null);
      return;
    }
    setFile(candidate);
    setShowFileRow(true);
    setFileError("");
    setErrors((current) => ({ ...current, screenshot: undefined }));
    setPreviewUrl(candidate.type.startsWith("image/") ? URL.createObjectURL(candidate) : null);
  }

  function removeFile() {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setPreviewUrl(null);
    setFile(null);
    setShowFileRow(false);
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
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) nextErrors.email = "Enter a valid email address.";
    if (!file) nextErrors.screenshot = "Please upload your payment screenshot.";
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length || !file) return;
    setSubmitting(true);
    try {
      await submitRegistration({ eventId: event.id, participantName: name.trim(), rollNo: rollNo.trim(), email: email.trim(), screenshotName: file.name, screenshotSize: file.size, screenshotFile: file });
      setSubmitted(true);
    } catch (error) {
      setErrors((current) => ({
        ...current,
        screenshot: error instanceof Error ? error.message : "Could not submit registration. Please try again.",
      }));
    } finally {
      setSubmitting(false);
    }
  }

  if (submitted) return <section className="registration-success" aria-live="polite"><span className="registration-success-icon"><Check size={27} strokeWidth={3} /></span><h2>Registration submitted</h2><p>Your payment screenshot will be reviewed by the organiser. You’ll get a confirmation email after they approve it.</p><div className="registration-summary"><strong>{event.name}</strong><span>{name} · {rollNo}</span></div></section>;

  return <>
    <section className="upi-payment-panel" aria-label="Payment details">
      <p className="upi-panel-label">Pay via UPI</p><p className="upi-amount">₹{amount}</p>
      <div className="upi-account"><div className="upi-account-copy"><strong>{event.upiId}</strong><span>{event.payeeName}</span></div><button className="upi-copy-button" type="button" onClick={copyUpi}>{copied ? "Copied ✓" : "Copy"}</button></div>
    </section>
    <form className="public-registration-form" noValidate onSubmit={handleSubmit}>
      <div className="registration-field"><label htmlFor="student-name">Full name</label><input id="student-name" name="name" autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} aria-invalid={Boolean(errors.name)} />{errors.name && <p className="registration-field-error">{errors.name}</p>}</div>
      <div className="registration-field-grid">
        <div className="registration-field"><label htmlFor="student-roll">Roll number</label><input id="student-roll" name="rollNo" value={rollNo} onChange={(e) => setRollNo(e.target.value)} aria-invalid={Boolean(errors.rollNo)} />{errors.rollNo && <p className="registration-field-error">{errors.rollNo}</p>}</div>
        <div className="registration-field"><label htmlFor="student-email">Email</label><input id="student-email" name="email" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} aria-invalid={Boolean(errors.email)} />{errors.email && <p className="registration-field-error">{errors.email}</p>}</div>
      </div>
      <div className="registration-field"><label htmlFor="payment-screenshot">Payment screenshot</label>
        <label className="registration-dropzone" htmlFor="payment-screenshot" onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); selectFile(e.dataTransfer.files[0]); }}>
          <Upload size={23} strokeWidth={2.3} aria-hidden="true" /><strong>Upload screenshot</strong><span>GPay, PhonePe or Paytm · PNG or JPG</span>
        </label>
        <input ref={inputRef} className="registration-file-input" id="payment-screenshot" name="screenshot" type="file" accept="image/png,image/jpeg,.png,.jpg,.jpeg" onChange={(e) => selectFile(e.target.files?.[0])} aria-invalid={Boolean(errors.screenshot || fileError)} aria-describedby={errors.screenshot || fileError ? "screenshot-error" : undefined} />
        {showFileRow && <div className="registration-selected-file">{previewUrl ? <Image className="registration-file-preview" src={previewUrl} alt="Selected payment screenshot preview" width={38} height={44} unoptimized /> : <span className="registration-file-icon"><FileImage size={21} aria-hidden="true" /></span>}<span className="registration-file-copy"><strong>{file?.name ?? "gpay-payment-299.png"}</strong><span>{file ? `${(file.size / 1024).toFixed(0)} KB · Ready to upload` : "PNG · ready to upload"}</span></span><span className="file-ready-pill"><Check size={12} aria-hidden="true" /> Ready</span><button type="button" className="remove-registration-file" aria-label="Remove selected screenshot" onClick={removeFile}><X size={17} /></button></div>}
        {(errors.screenshot || fileError) && <p className="registration-field-error" id="screenshot-error">{fileError || errors.screenshot}</p>}
      </div>
      <button className="registration-submit" type="submit" disabled={submitting}>{submitting && <LoaderCircle size={18} className="registration-spinner" aria-hidden="true" />}{submitting ? "Submitting…" : "Submit registration"}</button>
    </form>
    <p className="registration-privacy-note">Your screenshot is only used to confirm this payment.<br />You&apos;ll get a confirmation email once the organiser approves it.</p>
  </>;
}
