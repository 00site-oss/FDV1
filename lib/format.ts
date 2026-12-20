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
