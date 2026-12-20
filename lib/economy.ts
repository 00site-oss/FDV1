import { query as defaultQuery } from "./db";
import { expireStale } from "./stats";
import {
  ACCEPTANCE_BONUS, GIFT_CARD_CENTS, PASS_MARK, formulaScore, giftCardProgress, maxBlocks, round2, type ScoreParts,
} from "./score";

type Q = typeof defaultQuery;

/** Lock used by every action that spends or reserves Admin Savings (inside a tx). */
export const SAVINGS_LOCK = 774201;

export type ScoreBreakdown = ScoreParts & {
  formula: number;
  spentPoints: number;
  score: number; // current Overall Score (balance)
};

export async function scoreBreakdown(userId: number, q: Q = defaultQuery): Promise<ScoreBreakdown> {
  const [r] = await q(
    `WITH t AS (
       SELECT CASE WHEN status = 'completed' THEN COALESCE(score_pct, 1) ELSE 0 END::numeric AS pct
       FROM offers WHERE user_id = $1 AND status IN ('completed','abandoned')
     )
     SELECT
       (SELECT count(*) FROM t WHERE pct >= $2)::int                       AS correct_count,
       (SELECT count(*) FROM t WHERE pct <  $2)::int                       AS error_count,
       (SELECT COALESCE(sum(pct),0) FROM t WHERE pct >= $2)::float8        AS sum_correct,
       (SELECT COALESCE(sum(pct),0) FROM t WHERE pct <  $2)::float8        AS sum_error,
       (SELECT acceptance_at IS NOT NULL FROM users WHERE id = $1)         AS accepted,
       (SELECT COALESCE(sum(points),0) FROM conversions WHERE user_id = $1)::float8 AS converted,
       (SELECT COALESCE(sum(points),0) FROM gift_cards
          WHERE user_id = $1 AND status <> 'rejected')::float8             AS gifted`,
    [userId, PASS_MARK]
  );
  const parts: ScoreParts = {
    correctCount: r.correct_count,
    errorCount: r.error_count,
    sumCorrectPct: round2(r.sum_correct),
    sumErrorPct: round2(r.sum_error),
    acceptance: r.accepted ? ACCEPTANCE_BONUS : 0,
  };
  const formula = formulaScore(parts);
  const spentPoints = round2(r.converted + r.gifted);
  return { ...parts, formula, spentPoints, score: round2(formula - spentPoints) };
}

export async function overallScore(userId: number, q: Q = defaultQuery) {
  return (await scoreBreakdown(userId, q)).score;
}

/** Money the user has received (conversions + giveaways + promocode), in cents. */
export async function cashCents(userId: number, q: Q = defaultQuery): Promise<number> {
  const [r] = await q(
    `SELECT
       (SELECT COALESCE(sum(user_cents),0) FROM conversions WHERE user_id = $1) +
       (SELECT COALESCE(sum(reward_cents),0) FROM giveaway_claims WHERE user_id = $1) +
       (SELECT COALESCE(sum(amount_cents),0) FROM promo_redemptions WHERE user_id = $1) AS c`,
    [userId]
  );
  return Number(r.c);
}

/**
 * Admin Savings = 30% fees from conversions − everything paid or reserved from it.
 * There is deliberately no way to add money manually.
 * - promocode: amount × uses is reserved when it is created
 * - giveaways: reward × winners is reserved while running; after the end only claims count
 * - gift cards: $1 each unless rejected
 */
export async function savings(q: Q = defaultQuery) {
  const [r] = await q(
    `SELECT
       (SELECT COALESCE(sum(admin_cents),0) FROM conversions)::int AS fees,
       (SELECT COALESCE(sum(amount_cents * max_uses),0) FROM promocode)::int AS promo,
       (SELECT COALESCE(sum(CASE WHEN g.ends_at > now() THEN g.reward_cents * g.max_winners
                                 ELSE (SELECT COALESCE(sum(c.reward_cents),0) FROM giveaway_claims c WHERE c.giveaway_id = g.id) END),0)
          FROM giveaways g)::int AS giveaways,
       (SELECT COALESCE(sum(amount_cents),0) FROM gift_cards WHERE status <> 'rejected')::int AS gift_cards`
  );
  const fees = Number(r.fees), promo = Number(r.promo), giveaways = Number(r.giveaways), giftCards = Number(r.gift_cards);
  return { feesCents: fees, promoCents: promo, giveawaysCents: giveaways, giftCardsCents: giftCards,
           balanceCents: fees - promo - giveaways - giftCards };
}

/** Cash counting toward the next $1 gift card: cash earned − $1 per gift card already claimed. */
export async function giftCardTowardCents(userId: number, q: Q = defaultQuery): Promise<number> {
  const [r] = await q(
    "SELECT count(*)::int AS n FROM gift_cards WHERE user_id = $1 AND status <> 'rejected'", [userId]
  );
  return (await cashCents(userId, q)) - GIFT_CARD_CENTS * r.n;
}

/** Everything the Wallet page needs. */
export async function walletFor(userId: number) {
  await expireStale();
  const [b, cash, toward, sv, giveaways, promo, redeemed, conversions, cards] = await Promise.all([
    scoreBreakdown(userId),
    cashCents(userId),
    giftCardTowardCents(userId),
    savings(),
    defaultQuery(
      `SELECT g.id, g.title, g.target_score::float8 AS target_score, g.reward_cents, g.max_winners, g.starts_at, g.ends_at,
              (SELECT count(*)::int FROM giveaway_claims c WHERE c.giveaway_id = g.id) AS winners,
              EXISTS (SELECT 1 FROM giveaway_claims c WHERE c.giveaway_id = g.id AND c.user_id = $1) AS claimed
       FROM giveaways g WHERE g.starts_at <= now() AND g.ends_at > now() ORDER BY g.ends_at`,
      [userId]
    ),
    defaultQuery("SELECT 1 FROM promocode"),
    defaultQuery("SELECT amount_cents FROM promo_redemptions WHERE user_id = $1", [userId]),
    defaultQuery("SELECT id, points, user_cents, created_at FROM conversions WHERE user_id = $1 ORDER BY id DESC LIMIT 10", [userId]),
    defaultQuery("SELECT id, amount_cents, status, code, created_at FROM gift_cards WHERE user_id = $1 ORDER BY id DESC LIMIT 10", [userId]),
  ]);
  return {
    score: b.score,
    breakdown: b,
    cashCents: cash,
    maxBlocks: maxBlocks(b.score),
    giftCard: giftCardProgress(toward, sv.balanceCents),
    giveaways,
    promo: { exists: promo.length > 0, redeemed: redeemed.length > 0 },
    conversions,
    giftCards: cards,
  };
}
