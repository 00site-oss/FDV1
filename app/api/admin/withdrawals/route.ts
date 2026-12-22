import { route } from "@/lib/api";
import { query } from "@/lib/db";

export const dynamic = "force-dynamic";

export const GET = route(async () => ({
  withdrawals: await query(
    `SELECT w.id, w.method_name, w.points, w.usd_cents, w.account, w.status, w.note, w.created_at, w.handled_at, w.credits, w.code,
            u.email, u.name, u.id AS user_id
     FROM withdrawals w JOIN users u ON u.id = w.user_id
     ORDER BY (w.status = 'pending') DESC, w.id DESC LIMIT 300`
  ),
}), { admin: true });
