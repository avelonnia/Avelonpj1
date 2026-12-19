import type { Locale } from "./money";

const ISO_DATE_RE = /^(\d{4})-(\d{2})-(\d{2})$/;

export interface IsoDateParts {
  year: number;
  month: number;
  day: number;
}

/**
 * Strictly parses a pure business DATE string ("YYYY-MM-DD") without timezone shifts.
 */
export function parseIsoDate(isoDate: string): IsoDateParts {
  const match = ISO_DATE_RE.exec(isoDate);
  if (!match) {
    throw new Error(`Invalid ISO date format (expected YYYY-MM-DD): ${isoDate}`);
  }
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);

  const probe = new Date(Date.UTC(year, month - 1, day));
  if (
    probe.getUTCFullYear() !== year ||
    probe.getUTCMonth() !== month - 1 ||
    probe.getUTCDate() !== day
  ) {
    throw new Error(`Invalid calendar date: ${isoDate}`);
  }
  return { year, month, day };
}

export function isValidIsoDate(isoDate: string): boolean {
  try {
    parseIsoDate(isoDate);
    return true;
  } catch {
    return false;
  }
}

export function toUtcEpochDays(isoDate: string): number {
  const { year, month, day } = parseIsoDate(isoDate);
  return Math.floor(Date.UTC(year, month - 1, day) / 86_400_000);
}

/**
 * Formats a pure DATE string ("YYYY-MM-DD") in UTC to avoid J-1 timezone shift bugs.
 * fr -> "19/12/2026"
 * en -> "12/19/2026"
 */
export function formatIsoDate(
  isoDate: string,
  locale: Locale,
  style: "numeric" | "medium" = "numeric"
): string {
  const { year, month, day } = parseIsoDate(isoDate);
  const utcDate = new Date(Date.UTC(year, month - 1, day));
  const intlLocale = locale === "fr" ? "fr-FR" : "en-US";

  if (style === "medium") {
    return new Intl.DateTimeFormat(intlLocale, {
      timeZone: "UTC",
      day: "numeric",
      month: "short",
      year: "numeric",
    }).format(utcDate);
  }

  return new Intl.DateTimeFormat(intlLocale, {
    timeZone: "UTC",
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  }).format(utcDate);
}

/**
 * Returns the calendar date ("YYYY-MM-DD") in the specified IANA timezone.
 */
export function getTodayInTimeZone(
  timeZone: string,
  referenceDate: Date = new Date()
): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(referenceDate);

  const year = parts.find((p) => p.type === "year")?.value;
  const month = parts.find((p) => p.type === "month")?.value;
  const day = parts.find((p) => p.type === "day")?.value;

  if (!year || !month || !day) {
    throw new Error(`Unable to resolve date in timezone: ${timeZone}`);
  }
  return `${year}-${month}-${day}`;
}

export function diffDaysIso(fromIso: string, toIso: string): number {
  return toUtcEpochDays(toIso) - toUtcEpochDays(fromIso);
}

export function addDaysIso(isoDate: string, days: number): string {
  if (!Number.isInteger(days)) {
    throw new Error("days must be an integer");
  }
  const { year, month, day } = parseIsoDate(isoDate);
  const shifted = new Date(Date.UTC(year, month - 1, day + days));
  const y = shifted.getUTCFullYear();
  const m = String(shifted.getUTCMonth() + 1).padStart(2, "0");
  const d = String(shifted.getUTCDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}
