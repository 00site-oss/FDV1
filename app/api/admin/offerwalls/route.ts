import { route, body, HttpError } from "@/lib/api";
import { one, query } from "@/lib/db";
import { listWalls } from "@/lib/offerwalls";

export const dynamic = "force-dynamic";

export const GET = route(async () => {
  const [walls, stats] = await Promise.all([
    listWalls(),
    query(
      `SELECT offerwall_id,
              count(*) FILTER (WHERE kind = 'credit')::int AS credits,
              count(*) FILTER (WHERE kind = 'reversal')::int AS reversals,
              COALESCE(sum(points),0)::float8 AS net_points,
              COALESCE(sum(usd) FILTER (WHERE kind = 'credit'),0)::float8 AS revenue_usd
       FROM offer_conversions GROUP BY offerwall_id`
    ),
  ]);
  const by = new Map(stats.map((s) => [s.offerwall_id, s]));
  return { offerwalls: walls.map((w) => ({ ...w, stats: by.get(w.id) ?? null })) };
}, { admin: true });

/** Add another network. It starts switched off with generic settings to fill in. */
export const POST = route(async (req) => {
  const b = await body<{ name?: string; slug?: string }>(req);
  const name = String(b.name ?? "").trim().slice(0, 60);
  const slug = String(b.slug ?? name).trim().toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 40);
  if (!name) throw new HttpError(400, "Give the offerwall a name.");
  if (!slug) throw new HttpError(400, "Give it a short id (letters and numbers).");
  if (await one("SELECT 1 FROM offerwalls WHERE slug = $1", [slug])) throw new HttpError(409, "That id is already used.");
  const row = await one(
    "INSERT INTO offerwalls (slug, name, sort) VALUES ($1,$2,(SELECT COALESCE(max(sort),0)+1 FROM offerwalls)) RETURNING id",
    [slug, name]
  );
  return { id: row!.id, slug };
}, { admin: true });
