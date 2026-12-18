/** 1 → "1", 2.5 → "2.5", 3.125 → "3.13" */
export const fmtPts = (n: number | string) =>
  String(Math.round((Number(n) + Number.EPSILON) * 100) / 100);
