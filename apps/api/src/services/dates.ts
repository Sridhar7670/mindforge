/**
 * Validates that a string is a canonical IANA timezone identifier.
 */
export function isValidIanaTimeZone(tz: string): boolean {
  if (!tz || tz.trim() !== tz) {
    return false;
  }
  if (tz !== "UTC" && !tz.includes("/")) {
    return false;
  }
  try {
    Intl.DateTimeFormat(undefined, { timeZone: tz });
    return true;
  } catch {
    return false;
  }
}

/**
 * Normalizes a PostgreSQL DATE value (string 'YYYY-MM-DD' or Date) to 'YYYY-MM-DD'.
 */
export function toYmdString(value: string | Date): string {
  if (typeof value === "string") {
    return value.slice(0, 10);
  }
  const year = value.getFullYear();
  const month = String(value.getMonth() + 1).padStart(2, "0");
  const day = String(value.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

/**
 * Returns YYYY-MM-DD in the user's IANA timezone (DST-safe).
 */
export function getLocalDateString(timeZone: string, date: Date = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(date);
}

/**
 * Computes whole calendar-day difference between two YYYY-MM-DD strings.
 */
export function diffCalendarDays(earlierYmd: string, laterYmd: string): number {
  const [y1, m1, d1] = earlierYmd.split("-").map(Number);
  const [y2, m2, d2] = laterYmd.split("-").map(Number);
  const t1 = Date.UTC(y1, m1 - 1, d1);
  const t2 = Date.UTC(y2, m2 - 1, d2);
  return Math.round((t2 - t1) / (24 * 60 * 60 * 1000));
}

/**
 * Returns the YYYY-MM-DD for Monday of the ISO week containing `localYmd`.
 */
export function getLocalWeekStartYmd(localYmd: string): string {
  const [y, m, d] = localYmd.split("-").map(Number);
  const utc = new Date(Date.UTC(y, m - 1, d));
  const dayOfWeek = utc.getUTCDay(); // 0=Sun, 1=Mon, ..., 6=Sat
  const daysSinceMonday = (dayOfWeek + 6) % 7;
  utc.setUTCDate(utc.getUTCDate() - daysSinceMonday);
  return utc.toISOString().slice(0, 10);
}
