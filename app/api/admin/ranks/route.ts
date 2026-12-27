import { route, body } from "@/lib/api";
import { query } from "@/lib/db";
import { rankOf, type Perks, type RankCounts } from "@/lib/rank";
import { cleanPerks, perks, rankCounts } from "@/lib/rankPerks";

export const dynamic = "force-dynamic";

/** Rank benefits and every member's rank, highest first (the newest 500 members). */
export const GET = route(async () => {
  const rows = await query(
    `SELECT u.id, u.email, u.name, u.banned, ${rankCounts("u.id")} AS counts FROM users u
     WHERE u.role = 'user' AND u.deleted_at IS NULL ORDER BY u.id DESC LIMIT 500`
  );
  const members = rows
    .map(({ counts, ...u }) => ({ ...u, rank: rankOf(counts as RankCounts) }))
    .sort((a, b) => b.rank.score - a.rank.score);
  return { perks: await perks(), members };
}, { admin: true });

export const PUT = route(async (req) => {
  const p = cleanPerks(await body<Partial<Perks>>(req));
  await query("INSERT INTO rank_settings (id, perks) VALUES (1, $1) ON CONFLICT (id) DO UPDATE SET perks = $1", [JSON.stringify(p)]);
}, { admin: true });
