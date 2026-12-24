import { route } from "@/lib/api";
import { query } from "@/lib/db";
import { POINTS_PER_USD, minCashout, wallet } from "@/lib/rewards";

export const dynamic = "force-dynamic";

export const GET = route(async (_req, _ctx, user) => {
  const [w, methods, withdrawals] = await Promise.all([
    wallet(user.id),
    query("SELECT id, name, description, field_label, min_points, logo, kind, points_per_credit FROM payout_methods WHERE enabled ORDER BY sort, id"),
    query(
      `SELECT id, method_name, points, usd_cents, account, status, note, created_at, handled_at, credits, code,
              (code IS NOT NULL AND EXISTS (SELECT 1 FROM bonus_codes c JOIN bonus_redemptions r ON r.code_id = c.id WHERE c.code = withdrawals.code)) AS code_used
       FROM withdrawals WHERE user_id = $1 ORDER BY id DESC LIMIT 30`,
      [user.id]
    ),
  ]);
  return { ...w, minCashout: await minCashout(), pointsPerUsd: POINTS_PER_USD, methods, withdrawals };
});
