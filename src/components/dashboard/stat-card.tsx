import type { ReactNode } from "react";

type StatCardProps = {
  label: string;
  value: string;
  note: ReactNode;
  tone?: "default" | "amber";
};

export function StatCard({ label, value, note, tone = "default" }: StatCardProps) {
  return (
    <article className="dashboard-stat-card">
      <p className="dashboard-stat-label">{label}</p>
      <p className={`dashboard-stat-value${tone === "amber" ? " amber" : ""}`}>{value}</p>
      <p className={`dashboard-stat-note${tone === "amber" ? " amber" : ""}`}>{note}</p>
    </article>
  );
}
