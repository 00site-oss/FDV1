import { route, HttpError } from "@/lib/api";
import { one, query } from "@/lib/db";

export const dynamic = "force-dynamic";

const PAGE = 20;
const TYPES: Record<string, string[]> = {
  earned: ["offer", "bonus", "game"],
  cashout: ["withdrawal", "refund"],
  back: ["reversal"],
  other: ["admin"],
  day: ["offer", "bonus", "game", "reversal"], // what the earnings chart counts
};

/** The member's own points history, newest first. ?type= &q= &day=YYYY-MM-DD &tz= &before=<id of the last one shown> */
export const GET = route(async (req, _ctx, user) => {
  if (user.role !== "user") throw new HttpError(403, "Members only.");
  const sp = new URL(req.url).searchParams;
  const kinds = TYPES[sp.get("type") ?? ""] ?? null;
  const q = (sp.get("q") ?? "").trim().slice(0, 60).replace(/[\\%_]/g, "\\$&");
  const day = /^\d{4}-\d{2}-\d{2}$/.test(sp.get("day") ?? "") && !isNaN(Date.parse(sp.get("day")!)) ? sp.get("day") : null;
  const before = Number(sp.get("before")) || null;
  let tz = sp.get("tz") || "UTC";
  if (day && !(await one("SELECT 1 FROM pg_timezone_names WHERE name = $1", [tz]))) tz = "UTC";
  const rows = await query(
    `SELECT id, kind, reason, delta::float8 AS delta, created_at FROM points_ledger l
     WHERE user_id = $1
       AND ($2::text[] IS NULL OR kind = ANY($2))
       AND ($3 = '' OR reason ILIKE '%' || $3 || '%')
       AND ($4::date IS NULL OR (created_at AT TIME ZONE $5)::date = $4::date)
       AND ($6::int IS NULL OR (created_at, id) < (SELECT b.created_at, b.id FROM points_ledger b WHERE b.id = $6 AND b.user_id = $1))
     ORDER BY created_at DESC, id DESC LIMIT ${PAGE + 1}`,
    [user.id, kinds, q, day, tz, before]
  );
  return { items: rows.slice(0, PAGE), more: rows.length > PAGE };
});
