export { cn } from "cn";

export function formatEventDeadline(deadline: string, includeTime = false): string {
  const trimmed = deadline.trim();
  if (!trimmed) return "TBD";
  const date = trimmed.includes("T")
    ? new Date(trimmed)
    : new Date(`${trimmed}T23:59:59+05:30`);
  if (Number.isNaN(date.getTime())) return deadline;

  return new Intl.DateTimeFormat("en-IN", {
    day: "numeric",
    month: "short",
    ...(includeTime && trimmed.includes("T")
      ? { hour: "numeric", minute: "2-digit", hour12: true }
      : {}),
    timeZone: "Asia/Kolkata",
  }).format(date);
}

export function getInitials(name: string): string {
  const parts = name
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function getDefaultFutureDateTimeLocal(daysAhead = 7): string {
  const target = new Date(Date.now() + daysAhead * 24 * 60 * 60 * 1000);
  const year = target.getFullYear();
  const month = String(target.getMonth() + 1).padStart(2, "0");
  const day = String(target.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}T23:59`;
}

export function toDateTimeLocalValue(isoOrDate: string): string {
  const date = isoOrDate.includes("T")
    ? new Date(isoOrDate)
    : new Date(`${isoOrDate}T23:59:00+05:30`);
  if (Number.isNaN(date.getTime())) return getDefaultFutureDateTimeLocal();
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  const hours = String(date.getHours()).padStart(2, "0");
  const minutes = String(date.getMinutes()).padStart(2, "0");
  return `${year}-${month}-${day}T${hours}:${minutes}`;
}

export function getConfiguredBaseUrl(): string {
  const configured = process.env.NEXT_PUBLIC_APP_URL?.trim();
  if (configured) return configured.replace(/\/+$/, "");
  if (typeof window !== "undefined") return window.location.origin;
  return "";
}
