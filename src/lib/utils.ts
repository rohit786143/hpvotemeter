import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export const IST_TIMEZONE = "Asia/Kolkata";

export function formatISTDateTime(date: Date | string | null | undefined): string {
  if (!date) return "—";
  const d = typeof date === "string" ? new Date(date) : date;
  if (Number.isNaN(d.getTime())) return "—";
  return new Intl.DateTimeFormat("en-IN", {
    timeZone: IST_TIMEZONE,
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  }).format(d) + " IST";
}

export function formatISTDate(date: Date | string | null | undefined): string {
  if (!date) return "—";
  const d = typeof date === "string" ? new Date(date) : date;
  if (Number.isNaN(d.getTime())) return "—";
  return new Intl.DateTimeFormat("en-IN", {
    timeZone: IST_TIMEZONE,
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(d);
}

export function formatISTTime(date: Date | string | null | undefined): string {
  if (!date) return "—";
  const d = typeof date === "string" ? new Date(date) : date;
  if (Number.isNaN(d.getTime())) return "—";
  return new Intl.DateTimeFormat("en-IN", {
    timeZone: IST_TIMEZONE,
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: true,
  }).format(d) + " IST";
}

export function slugify(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^\w\s-]/g, "")
    .replace(/[\s_-]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

/**
 * Normalizes a candidate name for grouping suggestions across minor spacing,
 * casing, punctuation, or honorific differences.
 */
export function normalizeCandidateName(name: string): string {
  return name
    .trim()
    .toLowerCase()
    .replace(/^(shri|sh\.|smt\.|dr\.|er\.|thakur|pandit|pt\.|mr\.|mrs\.|ms\.)\s+/i, "")
    .replace(/[.,'"()\-_]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function sanitizeText(input: string | null | undefined, maxLength = 1000): string {
  if (!input) return "";
  return input
    .replace(/[<>]/g, "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, maxLength);
}

export function escapeCsvCell(value: unknown): string {
  const str = value === null || value === undefined ? "" : String(value);
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function getAppUrl(): string {
  return (process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000").replace(/\/+$/, "");
}

export const CANDIDATE_STATUS_LABELS: Record<string, { hi: string; en: string; color: string }> = {
  PUBLICLY_SUGGESTED: {
    hi: "जनता द्वारा सुझाया गया",
    en: "Publicly Suggested",
    color: "bg-amber-50 text-amber-800 border-amber-200",
  },
  ADMIN_APPROVED: {
    hi: "एडमिन स्वीकृत",
    en: "Admin Approved",
    color: "bg-blue-50 text-blue-800 border-blue-200",
  },
  VOTE_METER_LISTED: {
    hi: "Vote Meter सूचीबद्ध",
    en: "Vote Meter Listed",
    color: "bg-indigo-50 text-indigo-800 border-indigo-200",
  },
  OFFICIALLY_ANNOUNCED: {
    hi: "आधिकारिक घोषित",
    en: "Officially Announced",
    color: "bg-emerald-50 text-emerald-800 border-emerald-200",
  },
};

export const POLL_STATUS_LABELS: Record<string, { hi: string; en: string; color: string }> = {
  DRAFT: { hi: "ड्राफ्ट", en: "Draft", color: "bg-slate-100 text-slate-700 border-slate-200" },
  ACTIVE: { hi: "सक्रिय पोल", en: "Active Poll", color: "bg-emerald-50 text-emerald-700 border-emerald-200" },
  PAUSED: { hi: "अस्थायी रूप से रुका", en: "Paused", color: "bg-amber-50 text-amber-700 border-amber-200" },
  CLOSED: { hi: "पोल समाप्त", en: "Closed", color: "bg-rose-50 text-rose-700 border-rose-200" },
};

export const SUGGESTION_STATUS_LABELS: Record<string, { hi: string; en: string; color: string }> = {
  PENDING: { hi: "सत्यापन लंबित", en: "Pending Verification", color: "bg-amber-50 text-amber-800 border-amber-200" },
  VERIFICATION_REQUESTED: { hi: "जांच प्रक्रिया में", en: "Verification Requested", color: "bg-sky-50 text-sky-800 border-sky-200" },
  APPROVED: { hi: "स्वीकृत", en: "Approved", color: "bg-emerald-50 text-emerald-800 border-emerald-200" },
  REJECTED: { hi: "अस्वीकृत", en: "Rejected", color: "bg-rose-50 text-rose-800 border-rose-200" },
  MERGED: { hi: "विलय किया गया", en: "Merged Duplicate", color: "bg-purple-50 text-purple-800 border-purple-200" },
  ALREADY_LISTED: { hi: "पहले से सूचीबद्ध", en: "Already Listed", color: "bg-slate-100 text-slate-700 border-slate-200" },
};
