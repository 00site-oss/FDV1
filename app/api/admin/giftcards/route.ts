import { route } from "@/lib/api";
import { query } from "@/lib/db";

export const dynamic = "force-dynamic";

export const GET = route(async () => ({
  giftCards: await query(
    `SELECT g.id, g.amount_cents, g.points::float8 AS points, g.status, g.code, g.created_at, g.handled_at, u.email
     FROM gift_cards g JOIN users u ON u.id = g.user_id
     ORDER BY (g.status = 'pending') DESC, g.id DESC LIMIT 200`
  ),
}), { admin: true });
