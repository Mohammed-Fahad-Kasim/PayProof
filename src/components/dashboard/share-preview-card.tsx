import { ArrowRight, Check, CheckCircle2, Copy } from "lucide-react";

type SharePreviewCardProps = {
  name: string;
  fee: string;
  upiId: string;
  slug: string;
  baseUrl?: string;
  onCopy: () => void;
  copied: boolean;
};

export function SharePreviewCard({
  name,
  fee,
  upiId,
  slug,
  baseUrl,
  onCopy,
  copied,
}: SharePreviewCardProps) {
  const displayPrefix = baseUrl ? `${baseUrl.replace(/^https?:\/\//, "")}/e/` : "/e/";

  return (
    <aside className="share-preview-card" aria-label="Event sharing and student preview">
      <h2>Share this link</h2>
      <div className="share-link-panel">
        <span>{displayPrefix}{slug || "your-event"}</span>
        <button className="copy-link-button" type="button" onClick={onCopy}>
          {copied ? <Check size={15} aria-hidden="true" /> : <Copy size={15} aria-hidden="true" />}
          {copied ? "Copied ✓" : "Copy"}
        </button>
      </div>
      <p className="share-instructions">Paste it in your WhatsApp group, Instagram bio, or event poster QR code.</p>

      <ul className="share-checklist">
        <li><CheckCircle2 size={17} aria-hidden="true" /><span>Students pay <strong>₹{fee || "0"}</strong> to <strong>{upiId || "your UPI ID"}</strong></span></li>
        <li><CheckCircle2 size={17} aria-hidden="true" /><span>Every screenshot is read and checked automatically</span></li>
        <li><CheckCircle2 size={17} aria-hidden="true" /><span>You approve the clean ones and export the final list</span></li>
      </ul>

      <p className="gateway-note"><strong>No gateway, no commission.</strong> Money goes straight to your club&apos;s UPI account. PayProof only checks the screenshots.</p>

      <section className="student-preview" aria-label="What students see">
        <p className="student-preview-label">What students see</p>
        <h3>{name.trim() || "Your event name"}</h3>
        <div className="student-preview-payment"><span>Pay {upiId || "your UPI ID"}</span><strong>₹{fee || "0"}</strong></div>
        <p className="student-upload-note">Upload screenshot <ArrowRight size={13} aria-hidden="true" /> get checked automatically</p>
      </section>
    </aside>
  );
}
