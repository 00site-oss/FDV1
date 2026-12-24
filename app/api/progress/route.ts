import { route, HttpError } from "@/lib/api";
import { one, query } from "@/lib/db";
import { wallet } from "@/lib/rewards";

export const dynamic = "force-dynamic";

const DAYS = 30;

/** Earnings per day (in the member's own time zone), the cash-out options and the latest cash-out. */
export const GET = route(async (req, _ctx, user) => {
  if (user.role !== "user") throw new HttpError(403, "Members only.");
  let tz = new URL(req.url).searchParams.get("tz") || "UTC";
  if (!(await one("SELECT 1 FROM pg_timezone_names WHERE name = $1", [tz]))) tz = "UTC";
  const [w, days, methods, latest, totals] = await Promise.all([
    wallet(user.id),
    query(
      `SELECT to_char(d, 'YYYY-MM-DD') AS day,
              COALESCE(sum(l.delta) FILTER (WHERE l.kind IN ('offer','bonus','game')),0)::float8 AS points,
              COALESCE(-sum(l.delta) FILTER (WHERE l.kind = 'reversal'),0)::float8 AS reversed
       FROM generate_series((now() AT TIME ZONE $2)::date - ${DAYS - 1}, (now() AT TIME ZONE $2)::date, interval '1 day') d
       LEFT JOIN points_ledger l ON l.user_id = $1 AND l.created_at > now() - interval '${DAYS + 2} days' AND (l.created_at AT TIME ZONE $2)::date = d::date
       GROUP BY d ORDER BY d`,
      [user.id, tz]
    ),
    query("SELECT id, name, logo, kind, CASE WHEN kind = 'credits' THEN greatest(min_points, points_per_credit) ELSE min_points END AS need FROM payout_methods WHERE enabled ORDER BY need, sort, id"),
    one("SELECT id, method_name, usd_cents, credits, status, created_at, handled_at FROM withdrawals WHERE user_id = $1 ORDER BY id DESC LIMIT 1", [user.id]),
    one("SELECT COALESCE(sum(usd_cents) FILTER (WHERE status = 'paid'),0)::int AS paid, COALESCE(sum(usd_cents) FILTER (WHERE status = 'pending'),0)::int AS pending FROM withdrawals WHERE user_id = $1", [user.id]),
  ]);
  return { ...w, days, methods, latest, paidCents: totals!.paid, pendingCents: totals!.pending };
});
