import { Check } from "lucide-react";
import Link from "next/link";
import { ReviewQueuePreview } from "@/components/landing/review-queue-preview";

const benefits = ["Free for student clubs", "No payment gateway needed", "Set up in 2 minutes"];

export function Hero() {
  return (
    <section className="hero-grid" aria-labelledby="hero-title">
      <div className="hero-copy">
        <div className="eyebrow"><span className="eyebrow-dot" />Built for college clubs &amp; fests</div>
        <h1 className="hero-title" id="hero-title">Stop checking<br />300 payment<br /><span>screenshots.</span></h1>
        <p className="hero-description">Students pay by UPI and upload a screenshot. PayProof reads the UTR, amount and payee, flags duplicates and edited screenshots, and leaves you only the few that need a human.</p>
        <div className="hero-ctas">
          <Link className="button button-primary" href="/dashboard/events/new">Create your first event</Link>
          <Link className="button button-secondary" href="/dashboard">See a live demo</Link>
        </div>
        <ul className="benefits" aria-label="PayProof benefits">
          {benefits.map((benefit) => <li className="benefit" key={benefit}><Check size={13} strokeWidth={2.5} aria-hidden="true" />{benefit}</li>)}
        </ul>
      </div>
      <ReviewQueuePreview />
    </section>
  );
}
