export const DEFAULT_BASE_PAY = 2.5;

export const round2 = (n: number) => Math.round((n + Number.EPSILON) * 100) / 100;

/** Pay per task = base pay + the fixed amount of every active bonus event. */
export const payoutFor = (base: number, bonus = 0) => round2(round2(base) + bonus);
