/**
 * Calendar dates, such as the day a movie was watched. They're local days with
 * no time or time zone, stored as "YYYY-MM-DD". `Date` objects for them always
 * sit at local midnight.
 *
 * Also moments from the database, such as when something was logged, which
 * are full timestamps: read them with parseTimestamp.
 */

/** Midnight at the start of a date's day. */
export function startOfDay(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

/** A day before or after a date, by `days`. */
export function addDays(date: Date, days: number): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate() + days);
}

/** Whether two dates fall on the same day. */
export function isSameDay(a: Date, b: Date): boolean {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}

/**
 * A date's day as "YYYY-MM-DD". Not `toISOString`, which gives the day in UTC,
 * a day off in the evening or morning in many time zones.
 */
export function toISODate(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

/**
 * "YYYY-MM-DD" as a date at local midnight. Not `new Date(string)`, which reads
 * it as midnight UTC, the day before in the Americas.
 */
export function parseISODate(isoDate: string): Date {
  const [year, month, day] = isoDate.split("-").map(Number);
  return new Date(year, month - 1, day);
}

/** The day a movie was watched: "Today", "Yesterday", or e.g. "Mon, Jul 21". */
export function formatWatchedOn(date: Date): string {
  const today = startOfDay(new Date());
  if (isSameDay(date, today)) return "Today";
  if (isSameDay(date, addDays(today, -1))) return "Yesterday";

  return date.toLocaleDateString("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
    // Only dates from another year need it.
    year: date.getFullYear() === today.getFullYear() ? undefined : "numeric",
  });
}

/** A date's month, e.g. "December 2026". */
export function formatMonth(date: Date): string {
  return date.toLocaleDateString("en-US", { month: "long", year: "numeric" });
}

/** e.g. "Mon". */
export function formatWeekday(date: Date): string {
  return date.toLocaleDateString("en-US", { weekday: "short" });
}

/**
 * A moment from the database, such as when something was logged, e.g.
 * "2026-12-03T10:15:30.123456+00:00". Unlike a "YYYY-MM-DD" day, it says its
 * time zone, so `Date` reads it correctly, once its fraction of a second is cut
 * to the milliseconds that `Date` understands.
 */
export function parseTimestamp(timestamp: string): Date {
  return new Date(timestamp.replace(/(\.\d{3})\d+/, "$1"));
}

const MINUTE_MS = 60 * 1000;
const HOUR_MS = 60 * MINUTE_MS;
const DAY_MS = 24 * HOUR_MS;
const WEEK_MS = 7 * DAY_MS;

/**
 * How long ago a moment was, briefly: "now", "5m", "3h", "2d" or "4w", and
 * from five weeks ago its date, e.g. "Nov 26", with the year if it isn't this year's.
 */
export function formatTimeAgo(date: Date, now = new Date()): string {
  // A clock a little ahead of the phone's still reads as "now".
  const elapsed = Math.max(0, now.getTime() - date.getTime());
  if (elapsed < MINUTE_MS) return "now";
  if (elapsed < HOUR_MS) return `${Math.floor(elapsed / MINUTE_MS)}m`;
  if (elapsed < DAY_MS) return `${Math.floor(elapsed / HOUR_MS)}h`;
  if (elapsed < WEEK_MS) return `${Math.floor(elapsed / DAY_MS)}d`;
  if (elapsed < 5 * WEEK_MS) return `${Math.floor(elapsed / WEEK_MS)}w`;

  return date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: date.getFullYear() === now.getFullYear() ? undefined : "numeric",
  });
}
