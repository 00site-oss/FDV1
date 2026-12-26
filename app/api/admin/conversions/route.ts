import { route } from "@/lib/api";
import { query } from "@/lib/db";

export const dynamic = "force-dynamic";

export const GET = route(async () => ({
  conversions: await query(
    `SELECT c.id, o.name AS wall, c.txn_id, c.kind, c.points::float8 AS points, c.rank_bonus::float8 AS rank_bonus, c.usd::float8 AS usd,
            c.offer_name, c.reversed, c.ip, c.created_at, u.email
     FROM offer_conversions c JOIN offerwalls o ON o.id = c.offerwall_id JOIN users u ON u.id = c.user_id
     ORDER BY c.id DESC LIMIT 200`
  ),
}), { admin: true });
