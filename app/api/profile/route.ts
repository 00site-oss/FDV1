import { route, body, HttpError } from "@/lib/api";
import { cleanCountry } from "@/lib/country";
import { levelFor } from "@/lib/levels";
import { one, query } from "@/lib/db";
import { CHAT_UNLOCK, MIN_CASHOUT, wallet } from "@/lib/rewards";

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
    minCashout: MIN_CASHOUT,
    stats: { completed: stats?.completed ?? 0, bonus: stats?.bonus ?? 0, cashedOut: stats?.cashed_out ?? 0 },
    activity,
  };
});

/** Users can set (or correct) their country; it shows as a flag in chat and on the profile. */
export const PATCH = route(async (req, _ctx, user) => {
  const b = await body<{ country?: string }>(req);
  const c = cleanCountry(b.country);
  if (b.country && !c) throw new HttpError(400, "Pick a country from the list.");
  await query("UPDATE users SET country = $1 WHERE id = $2", [c, user.id]);
  return { ok: true, country: c };
});
