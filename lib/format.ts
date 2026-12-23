/** 1 → "1", 2.5 → "2.5", 3.125 → "3.13" */
export const fmtPts = (n: number | string) =>
  String(Math.round((Number(n) + Number.EPSILON) * 100) / 100);

/** "Closes in 42 min" for a task's closing time, or null when it never closes. */
export function closesIn(expires: string | null, now: number) {
  if (!expires) return null;
  const s = Math.max(0, Math.floor((new Date(expires).getTime() - now) / 1000));
  if (s <= 0) return "Closed";
  if (s < 60) return `Closes in ${s} sec`;
  return `Closes in ${Math.ceil(s / 60)} min`;
}

/** "just now", "5 min ago", "3 h ago", "2 days ago" */
export function timeAgo(at: string) {
  const min = Math.floor((Date.now() - new Date(at).getTime()) / 60000);
  if (min < 1) return "just now";
  if (min < 60) return `${min} min ago`;
  if (min < 1440) return `${Math.floor(min / 60)} h ago`;
  const d = Math.floor(min / 1440);
  return `${d} day${d === 1 ? "" : "s"} ago`;
}
