"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { CalendarDays, Download, ListChecks, Settings } from "lucide-react";
import { Logo } from "@/components/logo";

export type DashboardNavItem = "events" | "review" | "exports" | "settings";

type SidebarProps = {
  active: DashboardNavItem;
  reviewCount: number;
  reviewHref: string;
};

export function Sidebar({ active, reviewCount, reviewHref }: SidebarProps) {
  const pathname = usePathname();
  const currentActive: DashboardNavItem = pathname.startsWith("/dashboard/") && !pathname.startsWith("/dashboard/events/") ? "review" : active;
  const items = [
    { id: "events" as const, label: "Events", href: "/dashboard", Icon: CalendarDays },
    { id: "review" as const, label: "Review queue", href: reviewHref, Icon: ListChecks },
    { id: "exports" as const, label: "Exports", href: "#", Icon: Download },
    { id: "settings" as const, label: "Settings", href: "#", Icon: Settings },
  ];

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
      </nav>
      <div className="organiser-profile">
        <span className="profile-avatar" aria-hidden="true">F</span>
        <span className="profile-copy"><strong>Fahad</strong><small>ACM Student Chapter</small></span>
      </div>
    </aside>
  );
}
