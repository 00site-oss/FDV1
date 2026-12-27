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

/** Lowest tier that can use the chat (1 = Silver). Moderators and the owner always can. */
export const CHAT_TIER = 1;

/** Completion rate: members are warned from WARN down, below MIN the admin can deactivate the account (Admin → Users, To review). */
export const COMPLETION_MIN = 90;
export const COMPLETION_WARN = 95;

export type Rate = { rate: number; points: number; max: number };
export type Rank = { score: number; tier: number; credited: Rate; completion: Rate; quality: Rate; missing: { rate: number; days: number; active: number } };
export type RankCounts = { credited: number; stayed: number; leaves: number; chargebacks: number; days: number; active: number };

const between = (n: number, min: number, max: number) => Math.min(max, Math.max(min, n));

/** 0 = no rank, 1 = Silver, 2 = Gold, 3 = Platinum. */
export const tierOf = (score: number) => RANKS.filter((r) => score >= r.at).length;

/**
 * credited = offers and surveys credited, stayed = those credited while the member still had that offerwall open,
 * leaves = times they went back from an offerwall before being credited, chargebacks = offers a partner took back, days = whole days since
 * they joined (today isn't over, so it never counts against them), active = those days with a credited offer.
 */
export function rankOf({ credited, stayed, leaves, chargebacks, days, active }: RankCounts): Rank {
  const completion = between(100 + stayed - leaves, 0, 100);
  const r = {
    credited: { rate: Math.min(100, credited), points: Math.min(RANK_MAX.credited, credited), max: RANK_MAX.credited }, // starts at 0%
    completion: { rate: completion, points: Math.max(0, RANK_MAX.completion - (100 - completion)), max: RANK_MAX.completion }, // starts at 100%
    quality: { rate: Math.max(0, 100 - chargebacks), points: Math.max(0, RANK_MAX.quality - chargebacks), max: RANK_MAX.quality }, // starts at 100%
  };
  const missing = { rate: between(days - active, 0, 100), days, active };
  const score = Math.max(0, r.credited.points + r.completion.points + r.quality.points - missing.rate);
  return { ...r, missing, score, tier: tierOf(score) };
}

/** Rank benefits. Lists are Silver, Gold, Platinum. */
export type Perks = {
  bonus: number[]; // extra % on every credited offer
  sunday: number[]; // free points to claim on Sundays, 0 = none
  codes_from: number; // lowest tier that can redeem bonus codes, 0 = everyone
  preview_from: number; // lowest tier that sees new bonus codes early, 4 = nobody
};
export const DEFAULT_PERKS: Perks = { bonus: [5, 15, 30], sunday: [0, 0, 100], codes_from: 2, preview_from: 3 };
