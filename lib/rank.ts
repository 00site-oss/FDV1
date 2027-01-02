/**
 * Member rank, up to 100 points: Credited rate 50 + Completion rate 30 + Quality rate 20. 1% is 1 point: Credited counts up
 * from 0%, Completion and Quality start full at 100% and lose a point for every 1% below it.
 * The Missing rate (1% per day without a credited offer since they joined, 0% is best) is taken off the total.
 * What each rank gets is set in Admin → Ranks (lib/rankPerks.ts).
 */
export const RANK_MAX = { credited: 50, completion: 30, quality: 20 };
export const RANK_TOP = RANK_MAX.credited + RANK_MAX.completion + RANK_MAX.quality; // 100
export const RANKS = [
  { name: "Silver", at: 55, color: "#C9D3E6" },
  { name: "Gold", at: 75, color: "#F0C963" },
  { name: "Platinum", at: 85, color: "#8FE3EE" },
];

/** Completion rate: members are warned from WARN down, below MIN the admin can deactivate the account (Admin → Users, To review). */
export const COMPLETION_MIN = 90;
export const COMPLETION_WARN = 95;

export type Rate = { rate: number; points: number; max: number };
export type Rank = { score: number; tier: number; credited: Rate; completion: Rate; quality: Rate; missing: { rate: number; days: number; active: number } };
export type RankCounts = { credited: number; stayed: number; leaves: number; chargebacks: number; days: number; active: number; tokensUsed: number; daysUsed: number };

const between = (n: number, min: number, max: number) => Math.min(max, Math.max(min, n));

/** 0 = no rank, 1 = Silver, 2 = Gold, 3 = Platinum. */
export const tierOf = (score: number) => RANKS.filter((r) => score >= r.at).length;

/**
 * credited = offers and surveys credited, stayed = those credited while the member still had that offerwall open,
 * leaves = times they went back from an offerwall before being credited, chargebacks = offers a partner took back, days = whole days since
 * they joined (today isn't over, so it never counts against them), active = those days with a credited offer.
 * tokensUsed and daysUsed = chargebacks and missed days the member covered: they don't count.
 */
export function rankOf({ credited, stayed, leaves, chargebacks, days, active, tokensUsed, daysUsed }: RankCounts): Rank {
  const taken = Math.max(0, chargebacks - tokensUsed);
  const completion = between(100 + stayed - leaves, 0, 100);
  const r = {
    credited: { rate: Math.min(100, credited), points: Math.min(RANK_MAX.credited, credited), max: RANK_MAX.credited }, // starts at 0%
    completion: { rate: completion, points: Math.max(0, RANK_MAX.completion - (100 - completion)), max: RANK_MAX.completion }, // starts at 100%
    quality: { rate: Math.max(0, 100 - taken), points: Math.max(0, RANK_MAX.quality - taken), max: RANK_MAX.quality }, // starts at 100%
  };
  const missing = { rate: between(days - active - daysUsed, 0, 100), days, active };
  const score = Math.max(0, r.credited.points + r.completion.points + r.quality.points - missing.rate);
  return { ...r, missing, score, tier: tierOf(score) };
}

/** Rank benefits. Lists are Silver, Gold, Platinum. */
export type Perks = {
  bonus: number[]; // extra % on every credited offer: 50 = 1.5x points
  sunday: number[]; // free points to claim on Sundays, 0 = none
  tokens: number[]; // chargebacks a member can cover, once in total (the highest rank they reached counts)
  days: number[]; // missed days a member can cover, once in total
  codes_from: number; // lowest tier that can redeem bonus codes, 0 = everyone
  preview_from: number; // lowest tier that sees new bonus codes early, 4 = nobody
  wait: number; // hours a member without a rank waits for the points of an offer, 0 = none
  wait_big: number; // the same for offers over `big` points
  big: number;
};
export const DEFAULT_PERKS: Perks = { bonus: [0, 50, 200], sunday: [0, 0, 100], tokens: [1, 2, 3], days: [0, 1, 3], codes_from: 2, preview_from: 3, wait: 24, wait_big: 72, big: 4000 };

const time = (h: number) => (h >= 48 && h % 24 === 0 ? `${h / 24} days` : `${h} hour${h === 1 ? "" : "s"}`);
/** "24 hours, or 3 days for offers over 4,000 points". Empty when nobody waits. */
export function waitText(p: Pick<Perks, "wait" | "wait_big" | "big">) {
  const over = `offers over ${p.big.toLocaleString("en-US")} points`;
  if (!p.wait && !p.wait_big) return "";
  if (p.wait === p.wait_big) return time(p.wait);
  return p.wait ? `${time(p.wait)}, or ${p.wait_big ? time(p.wait_big) : "no time"} for ${over}` : `${time(p.wait_big)} for ${over}`;
}
