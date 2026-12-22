import Link from "next/link";
import { HowItWorks } from "@/components/landing/how-it-works";
import { Hero } from "@/components/landing/hero";
import { Navbar } from "@/components/landing/navbar";

export default function Home() {
  return (
    <>
      <Navbar />
      <main className="page-shell">
        <Hero />
        <HowItWorks />
        <section
          className="steps-grid"
          id="for-clubs"
          aria-label="Built for college clubs"
          style={{ marginTop: "2rem" }}
        >
          <article className="step-card">
            <span className="step-number" aria-hidden="true">✓</span>
            <div>
              <h2 className="step-title">Zero gateway fees</h2>
              <p className="step-description">
                Students pay straight to your club&apos;s UPI ID. No payment gateway, no commission, no KYC delays.
              </p>
            </div>
          </article>
          <article className="step-card">
            <span className="step-number" aria-hidden="true">✓</span>
            <div>
              <h2 className="step-title">Automatic fraud checks</h2>
              <p className="step-description">
                Duplicate UTRs, reused screenshots, wrong amounts, and wrong payees are flagged before you even open the queue.
              </p>
            </div>
          </article>
          <article className="step-card" id="pricing">
            <span className="step-number" aria-hidden="true">₹0</span>
            <div>
              <h2 className="step-title">Free for student clubs</h2>
              <p className="step-description">
                Create unlimited registration links and export approved CSV lists for free.{" "}
                <Link href="/dashboard/events/new" style={{ textDecoration: "underline" }}>
                  Get started
                </Link>
              </p>
            </div>
          </article>
        </section>
      </main>
    </>
  );
}
