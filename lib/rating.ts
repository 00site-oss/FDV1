/**
 * Overall rating (0-100) = sum of six factor scores.
 * Max points: acceptance 30 · completion 15 · on-time 30 · quality 10 ·
 *             customer rating 10 · last-30-day orders 5   (= 100)
 *
 * All tunable numbers live in CONFIG below.
 * Calibrated so these inputs give exactly 69:
 *   acceptance 26% → 11, completion 96% → 7, on-time 100% → 30,
 *   quality 100% → 10, rating 5★ → 10, 66 orders → 1.
 */
export const CONFIG = {
  max: { acceptance: 30, completion: 15, onTime: 30, quality: 10, rating: 10, orders: 5 },
  acceptanceFullAt: 70, // % acceptance that earns full points (linear below)
  completionFloor: 92.5, // % completion that earns 0 points (linear up to 100)
  onTimeFloor: 80, // % on-time that earns 0 points
  qualityFloor: 80, // % quality that earns 0 points
  ratingFloor: 3, // stars that earn 0 points (linear up to 5)
  ordersForFull: 330, // accepted quizzes in 30 days that earn full points
  tiers: [55, 75, 85], // gauge milestones
};

export type Level = "Low" | "Moderate" | "High" | "Very high";

export type RatingInputs = {
  acceptancePct: number | null; // last 100 offers answered
  completionPct: number | null; // last 100 accepted quizzes
  onTimePct: number | null; // last 100 completed
  qualityPct: number | null; // last 100 completed
  customerStars: number | null; // avg of last 100 completed (0-5)
  orders30: number; // accepted quizzes in last 30 days
};

export type Factor = {
  key: "acceptance" | "completion" | "onTime" | "quality" | "rating" | "orders";
  label: string;
  value: string; // "26%", "5", "66", "—"
  isStar?: boolean;
  points: number;
  max: number;
  level: Level | null;
};

const clamp = (n: number, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, n));
const frac = (v: number, floor: number, full: number) => clamp((v - floor) / (full - floor));

function level(v: number, cuts: [number, number, number]): Level {
  return v < cuts[0] ? "Low" : v < cuts[1] ? "Moderate" : v < cuts[2] ? "High" : "Very high";
}

const pct = (v: number | null) => (v === null ? "—" : `${Math.round(v)}%`);

export function computeRating(i: RatingInputs) {
  const c = CONFIG;
  const pts = (share: number, max: number) => Math.round(share * max);

  const factors: Factor[] = [
    {
      key: "acceptance",
      label: "Acceptance rate",
      value: pct(i.acceptancePct),
      points: i.acceptancePct === null ? 0 : pts(frac(i.acceptancePct, 0, c.acceptanceFullAt), c.max.acceptance),
      max: c.max.acceptance,
      level: i.acceptancePct === null ? null : level(i.acceptancePct, [50, 70, 85]),
    },
    {
      key: "completion",
      label: "Completion rate",
      value: pct(i.completionPct),
      points: i.completionPct === null ? 0 : pts(frac(i.completionPct, c.completionFloor, 100), c.max.completion),
      max: c.max.completion,
      level: i.completionPct === null ? null : level(i.completionPct, [90, 98, 100]),
    },
    {
      key: "onTime",
      label: "On-time rate",
      value: pct(i.onTimePct),
      points: i.onTimePct === null ? 0 : pts(frac(i.onTimePct, c.onTimeFloor, 100), c.max.onTime),
      max: c.max.onTime,
      level: i.onTimePct === null ? null : level(i.onTimePct, [80, 90, 97]),
    },
    {
      key: "quality",
      label: "Quality rate",
      value: pct(i.qualityPct),
      points: i.qualityPct === null ? 0 : pts(frac(i.qualityPct, c.qualityFloor, 100), c.max.quality),
      max: c.max.quality,
      level: i.qualityPct === null ? null : level(i.qualityPct, [80, 90, 97]),
    },
    {
      key: "rating",
      label: "Customer rating",
      value: i.customerStars === null ? "—" : String(Math.round(i.customerStars * 10) / 10),
      isStar: i.customerStars !== null,
      points: i.customerStars === null ? 0 : pts(frac(i.customerStars, c.ratingFloor, 5), c.max.rating),
      max: c.max.rating,
      level: i.customerStars === null ? null : level(i.customerStars, [3.5, 4.5, 4.8]),
    },
    {
      key: "orders",
      label: "Last 30-day quizzes",
      value: String(i.orders30),
      points: pts(clamp(i.orders30 / c.ordersForFull), c.max.orders),
      max: c.max.orders,
      level: level(i.orders30, [20, 100, 200]),
    },
  ];

  const overall = factors.reduce((s, f) => s + f.points, 0);
  const reached = c.tiers.filter((t) => overall >= t).length; // 0..3
  return { overall, factors, tiers: c.tiers, tierReached: reached };
}

/** Stars a single quiz earns: 4 of 5 correct = 0.8 × 5 = 4 stars. */
export const starsFor = (score: number, total: number) =>
  total > 0 ? Math.round((score / total) * 5 * 100) / 100 : 0;

/**
 * Ranks come from the overall rating. Pay per quiz = base × multiplier + active bonuses.
 * Bonus events are a fixed amount and are NOT multiplied.
 */
export const RANKS = [
  { name: "Bronze", min: 0, multiplier: 1 },
  { name: "Silver", min: 55, multiplier: 1.25 },
  { name: "Gold", min: 75, multiplier: 2.5 },
  { name: "Platinum", min: 85, multiplier: 5 },
] as const;

export const DEFAULT_BASE_PAY = 2.5;

export function rankFor(overall: number) {
  let r: (typeof RANKS)[number] = RANKS[0];
  for (const x of RANKS) if (overall >= x.min) r = x;
  return r;
}

export const round2 = (n: number) => Math.round((n + Number.EPSILON) * 100) / 100;

export function payoutFor(base: number, multiplier: number, bonus = 0) {
  return round2(round2(base * multiplier) + bonus);
}
