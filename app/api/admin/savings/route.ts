import { route } from "@/lib/api";
import { query } from "@/lib/db";
import { savings } from "@/lib/economy";

export const dynamic = "force-dynamic";

/**
 * Admin Savings: funded only by the 30% conversion fee. Read-only on purpose —
 * there is no endpoint to add money manually.
 */
export const GET = route(async () => {
  const [sv, totals, promo, promoUsed] = await Promise.all([
    savings(),
    query(`SELECT count(*)::int AS conversions, COALESCE(sum(points),0)::int AS points,
                  COALESCE(sum(user_cents),0)::int AS user_cents FROM conversions`),
    query("SELECT code, amount_cents, max_uses, created_at FROM promocode"),
    query("SELECT count(*)::int AS n FROM promo_redemptions"),
  ]);
  return {
    savings: sv,
    totals: totals[0],
    promocode: promo[0] ? { ...promo[0], used: promoUsed[0].n } : null,
  };
}, { admin: true });
