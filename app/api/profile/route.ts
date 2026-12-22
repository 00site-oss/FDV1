import { route } from "@/lib/api";
import { levelFor } from "@/lib/levels";
import { one, query } from "@/lib/db";
import { CHAT_UNLOCK, minCashout, wallet } from "@/lib/rewards";

export const dynamic = "force-dynamic";

export const GET = route(async (_req, _ctx, user) => {
  const [w, since, stats, activity] = await Promise.all([
    wallet(user.id),
    one("SELECT created_at FROM users WHERE id = $1", [user.id]),
    one(
      `SELECT
         (SELECT count(*)::int FROM offer_conversions WHERE user_id = $1 AND kind = 'credit' AND NOT reversed) AS completed,
         (SELECT COALESCE(sum(delta),0)::float8 FROM points_ledger WHERE user_id = $1 AND kind = 'bonus') AS bonus,
         (SELECT COALESCE(sum(points),0)::float8 FROM withdrawals WHERE user_id = $1 AND status = 'paid') AS cashed_out`,
      [user.id]
    ),
    query(
      `SELECT id, kind, reason, delta::float8 AS delta, created_at
       FROM points_ledger WHERE user_id = $1 ORDER BY id DESC LIMIT 30`,
      [user.id]
    ),
  ]);
  return {
    user: { ...user, created_at: since?.created_at ?? null },
    level: levelFor(w.earned),
    ...w,
    chatUnlock: CHAT_UNLOCK,
    minCashout: await minCashout(),
    stats: { completed: stats?.completed ?? 0, bonus: stats?.bonus ?? 0, cashedOut: stats?.cashed_out ?? 0 },
    activity,
  };
});
