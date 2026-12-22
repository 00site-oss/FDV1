import { route, body, HttpError } from "@/lib/api";
import { one, query } from "@/lib/db";
import { cleanSettings, settings } from "@/lib/game";

export const dynamic = "force-dynamic";

export const GET = route(async () => {
  const [s, stats] = await Promise.all([
    settings(),
    one(`SELECT count(*)::int AS plays,
                count(*) FILTER (WHERE status = 'won')::int AS wins,
                COALESCE(sum(prize_points) FILTER (WHERE status = 'won'),0)::int AS points_paid,
                (SELECT COALESCE(sum(delta),0)::int FROM credit_ledger WHERE kind = 'code') AS credits_given
         FROM game_plays`),
  ]);
  return { settings: s, stats };
}, { admin: true });

export const PUT = route(async (req) => {
  let s;
  try {
    s = cleanSettings(await body(req));
  } catch (e) {
    throw new HttpError(400, (e as Error).message);
  }
  await query("UPDATE game_settings SET win_pct = $1, prizes = $2 WHERE id = 1", [s.win_pct, JSON.stringify(s.prizes)]);
  return { ok: true };
}, { admin: true });
