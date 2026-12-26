/**
 * Member rank, up to 55 points: Credited rate 30 + Completion rate 15 + Quality rate 10. Every +1% or -1% is 1 point.
 * It is only shown to the member; it doesn't change points or payouts.
 */
export const RANK_MAX = { credited: 30, completion: 15, quality: 10 };
export const RANKS = [
  { name: "Silver", at: 18, color: "#C9D3E6" },
  { name: "Gold", at: 28, color: "#F0C963" },
  { name: "Platinum", at: 55, color: "#8FE3EE" },
];

export type Rate = { rate: number; points: number; max: number };
export type Rank = { score: number; credited: Rate; completion: Rate; quality: Rate };

/**
 * credited = offers and surveys credited, stayed = those credited while the member still had that offerwall open,
 * left = those credited after they closed it, chargebacks = offers a partner took back.
 */
export function rankOf({ credited, stayed, left, chargebacks }: { credited: number; stayed: number; left: number; chargebacks: number }): Rank {
  const r: Omit<Rank, "score"> = {
    credited: { rate: Math.min(100, credited), points: Math.min(RANK_MAX.credited, credited), max: RANK_MAX.credited }, // starts at 0%
    completion: { rate: stayed + left ? Math.round((stayed / (stayed + left)) * 100) : 100, points: Math.min(RANK_MAX.completion, stayed), max: RANK_MAX.completion },
    quality: { rate: Math.max(0, 100 - chargebacks), points: Math.max(0, RANK_MAX.quality - chargebacks), max: RANK_MAX.quality },
  };
  return { ...r, score: r.credited.points + r.completion.points + r.quality.points };
}
