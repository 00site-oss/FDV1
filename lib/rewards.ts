import { query as defaultQuery } from "./db";
import { FROM_POINTS, worksIn } from "./giftcards";

/** Points rules. 1,000 points = $1. */
export const POINTS_PER_USD = 1000;
export const MIN_CASHOUT = 1000; // fallback when no cash-out option is set up yet
export const CHAT_UNLOCK = 500; // points earned from offers/surveys to unlock chat

type Q = typeof defaultQuery;

export const pointsToCents = (points: number) => Math.round((points / POINTS_PER_USD) * 100);
export const round2 = (n: number) => Math.round((n + Number.EPSILON) * 100) / 100;

/** balance: spendable points; earned: lifetime points from offers/surveys minus reversals. */
export async function wallet(userId: number, q: Q = defaultQuery) {
  const [r] = await q(
    `SELECT COALESCE(SUM(delta),0)::float8 AS balance,
            COALESCE(SUM(delta) FILTER (WHERE kind IN ('offer','reversal')),0)::float8 AS earned
     FROM points_ledger WHERE user_id = $1`,
    [userId]
  );
  return { balance: round2(r.balance), earned: round2(r.earned) };
}

/** Points needed to cash out = the lowest minimum among the enabled options that work in the country (1,000 if none yet). */
export async function minCashout(country: string, q: Q = defaultQuery): Promise<number> {
  const [r] = await q(`SELECT min(${FROM_POINTS}) AS m FROM payout_methods m WHERE m.enabled AND ${worksIn("$1")}`, [country]);
  return r?.m ?? MIN_CASHOUT;
}
