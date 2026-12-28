import { route, body, HttpError } from "@/lib/api";
import { one, query } from "@/lib/db";
import { rankOf } from "@/lib/rank";
import { perks, rankCounts, sundayClaim } from "@/lib/rankPerks";
import { wallet } from "@/lib/rewards";
import { vgcSettings } from "@/lib/vgc";

export const dynamic = "force-dynamic";

export const GET = route(async (_req, _ctx, user) => {
  const [w, since, stats] = await Promise.all([
    wallet(user.id),
    one("SELECT created_at, hide_profile FROM users WHERE id = $1", [user.id]),
    one(
      `SELECT
         (SELECT count(*)::int FROM offer_conversions WHERE user_id = $1 AND kind = 'credit' AND NOT reversed) AS completed,
         ${rankCounts("$1::int")} AS counts,
         (SELECT COALESCE(sum(points),0)::float8 FROM withdrawals WHERE user_id = $1 AND status = 'paid') AS cashed_out`,
      [user.id]
    ),
  ]);
  const rank = rankOf(stats!.counts);
  const p = await perks(), vgc = await vgcSettings();
  return {
    user: { ...user, created_at: since?.created_at ?? null },
    hidden: !!since?.hide_profile,
    rank,
    perks: p,
    cardFees: vgc.enabled ? vgc.activation : null,
    walls: await query("SELECT name, min_tier FROM offerwalls WHERE enabled AND NOT paused AND app_id <> '' AND min_tier > 0 ORDER BY sort, id"),
    claim: await sundayClaim(user.id, rank.tier, p),
    ...w,
    stats: { completed: stats?.completed ?? 0, cashedOut: stats?.cashed_out ?? 0 },
  };
});

/** The member hides or shows their profile to other members. */
export const PATCH = route(async (req, _ctx, user) => {
  const { hidden } = await body<{ hidden?: unknown }>(req);
  if (typeof hidden !== "boolean") throw new HttpError(400, "Nothing to change.");
  await query("UPDATE users SET hide_profile = $1 WHERE id = $2", [hidden, user.id]);
  return { hidden };
});
