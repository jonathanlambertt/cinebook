/**
 * Calendar dates, such as the day a movie was watched. They're local days with
 * no time or time zone, stored as "YYYY-MM-DD". `Date` objects here always sit
 * at local midnight.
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
