/** 148 minutes as "2h 28m". */
export function formatRuntime(totalMinutes: number): string {
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;

  if (hours === 0) return `${minutes}m`;
  if (minutes === 0) return `${hours}h`;
  return `${hours}h ${minutes}m`;
}

/**
 * A movie's release year and runtime, as "2010 · 2h 28m". The runtime is left
 * out when it's unknown.
 */
export function formatYearAndRuntime(
  releaseDate: string | null,
  runtime: number | null | undefined,
): string {
  const year = releaseDate?.slice(0, 4) ?? "Release date unknown";
  return runtime ? `${year} · ${formatRuntime(runtime)}` : year;
}
