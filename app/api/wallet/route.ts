import { route } from "@/lib/api";
import { query } from "@/lib/db";
import { countryOf } from "@/lib/country";
import { AMOUNTS, worksIn } from "@/lib/giftcards";
import { POINTS_PER_USD, minCashout, wallet } from "@/lib/rewards";

export const dynamic = "force-dynamic";

export const GET = route(async (req, _ctx, user) => {
  const country = countryOf(user, req);
  const [w, methods, withdrawals, giftCards, history] = await Promise.all([
    wallet(user.id),
    query(
      `SELECT m.id, m.name, m.description, m.field_label, m.min_points, m.logo, m.kind, m.points_per_credit, m.currency, m.countries, ${AMOUNTS} AS amounts
       FROM payout_methods m WHERE m.enabled AND ${worksIn("$1")} ORDER BY m.sort, m.id`,
      [country]
    ),
    query(
      `SELECT id, method_name, points, usd_cents, account, status, note, created_at, handled_at, credits, code, tx_url,
              (code IS NOT NULL AND EXISTS (SELECT 1 FROM bonus_codes c JOIN bonus_redemptions r ON r.code_id = c.id WHERE c.code = withdrawals.code)) AS code_used
       FROM withdrawals WHERE user_id = $1 AND NOT EXISTS (SELECT 1 FROM gift_codes g WHERE g.withdrawal_id = withdrawals.id) ORDER BY id DESC LIMIT 30`,
      [user.id]
    ),
    query(
      `SELECT w.id, w.method_name, w.points, w.created_at, g.code, g.amount_cents, g.currency, COALESCE(m.logo, '') AS logo
       FROM withdrawals w JOIN gift_codes g ON g.withdrawal_id = w.id LEFT JOIN payout_methods m ON m.id = w.method_id
       WHERE w.user_id = $1 ORDER BY w.id DESC LIMIT 200`,
      [user.id]
    ),
    query(
      `SELECT id, delta::float8 AS delta, reason, kind, created_at, CASE WHEN available_at > now() THEN available_at END AS arrives FROM points_ledger
       WHERE user_id = $1 ORDER BY id DESC LIMIT 40`,
      [user.id]
    ),
  ]);
  return { ...w, minCashout: await minCashout(country), pointsPerUsd: POINTS_PER_USD, methods, withdrawals, giftCards, history };
});
