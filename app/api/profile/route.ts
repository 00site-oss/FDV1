import { route } from "@/lib/api";
import { levelFor } from "@/lib/levels";
import { one } from "@/lib/db";
import { rankOf } from "@/lib/rank";
import { wallet } from "@/lib/rewards";

export const dynamic = "force-dynamic";

export const GET = route(async (_req, _ctx, user) => {
  const [w, since, stats] = await Promise.all([
    wallet(user.id),
    one("SELECT created_at FROM users WHERE id = $1", [user.id]),
    one(
      `SELECT
         (SELECT count(*)::int FROM offer_conversions WHERE user_id = $1 AND kind = 'credit' AND NOT reversed) AS completed,
         (SELECT json_build_object(
            'credited', count(*) FILTER (WHERE kind = 'credit'), 'chargebacks', count(*) FILTER (WHERE kind = 'reversal'),
            'stayed', count(*) FILTER (WHERE kind = 'credit' AND in_wall), 'left', count(*) FILTER (WHERE kind = 'credit' AND NOT in_wall))
          FROM offer_conversions WHERE user_id = $1) AS counts,
         (SELECT COALESCE(sum(points),0)::float8 FROM withdrawals WHERE user_id = $1 AND status = 'paid') AS cashed_out`,
      [user.id]
    ),
  ]);
  return {
    user: { ...user, created_at: since?.created_at ?? null },
    level: levelFor(w.earned),
    rank: rankOf(stats!.counts),
    ...w,
    stats: { completed: stats?.completed ?? 0, cashedOut: stats?.cashed_out ?? 0 },
  };
});
