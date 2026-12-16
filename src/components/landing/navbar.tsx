import { Logo } from "@/components/logo";
import Link from "next/link";

export function Navbar() {
  return (
    <header>
      <nav className="nav-shell" aria-label="Main navigation">
        <Logo />
        <div className="nav-links">
          <a href="#how-it-works">How it works</a>
          <a href="#for-clubs">For clubs</a>
          <a href="#pricing">Pricing</a>
        </div>
        <div className="nav-actions">
          <Link className="button button-ghost" href="/login">Log in</Link>
          <Link className="button button-ink" href="/dashboard/events/new">Create event</Link>
        </div>
      </nav>
    </header>
  );
}
