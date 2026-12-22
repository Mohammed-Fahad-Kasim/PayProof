"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { CalendarDays, Download, ListChecks, LogOut, Settings } from "lucide-react";
import { Logo } from "@/components/logo";
import { createClient } from "@/lib/supabase/client";

export type DashboardNavItem = "events" | "review" | "exports" | "settings";

type SidebarProps = {
  active: DashboardNavItem;
  reviewCount: number;
  reviewHref: string;
  organiser: {
    name: string;
    subtitle: string;
    initial: string;
  };
};

export function Sidebar({ active, reviewCount, reviewHref, organiser }: SidebarProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [signingOut, setSigningOut] = useState(false);

  const currentActive: DashboardNavItem =
    pathname === "/dashboard/exports"
      ? "exports"
      : pathname === "/dashboard/settings"
        ? "settings"
        : pathname === "/dashboard" || pathname.startsWith("/dashboard/events/")
          ? "events"
          : pathname.startsWith("/dashboard/")
            ? "review"
            : active;

  const items = [
    { id: "events" as const, label: "Events", href: "/dashboard", Icon: CalendarDays },
    { id: "review" as const, label: "Review queue", href: reviewHref, Icon: ListChecks },
    { id: "exports" as const, label: "Exports", href: "/dashboard/exports", Icon: Download },
    { id: "settings" as const, label: "Settings", href: "/dashboard/settings", Icon: Settings },
  ];

  async function handleSignOut() {
    if (signingOut) return;
    setSigningOut(true);
    try {
      const supabase = createClient();
      await supabase.auth.signOut();
      router.push("/login");
      router.refresh();
    } finally {
      setSigningOut(false);
    }
  }

  return (
    <aside className="dashboard-sidebar">
      <div className="dashboard-brand"><Logo /></div>
      <nav className="dashboard-nav" aria-label="Organiser navigation">
        {items.map(({ id, label, href, Icon }) => (
          <Link className={`dashboard-nav-item${currentActive === id ? " active" : ""}`} href={href} key={id} aria-current={currentActive === id ? "page" : undefined}>
            <Icon size={17} strokeWidth={1.9} aria-hidden="true" />
            <span>{label}</span>
            {id === "review" && reviewCount > 0 && <span className="nav-count">{reviewCount}</span>}
          </Link>
        ))}
        <button
          type="button"
          className="dashboard-nav-item"
          onClick={() => void handleSignOut()}
          disabled={signingOut}
          style={{ cursor: signingOut ? "wait" : "pointer" }}
        >
          <LogOut size={17} strokeWidth={1.9} aria-hidden="true" />
          <span>{signingOut ? "Logging out…" : "Log out"}</span>
        </button>
      </nav>
      <div className="organiser-profile">
        <span className="profile-avatar" aria-hidden="true">{organiser.initial}</span>
        <span className="profile-copy"><strong>{organiser.name}</strong><small>{organiser.subtitle}</small></span>
      </div>
    </aside>
  );
}
