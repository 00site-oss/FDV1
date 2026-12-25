import { route } from "@/lib/api";
import { query } from "@/lib/db";

export const dynamic = "force-dynamic";

export const GET = route(async () => ({
  withdrawals: await query(
    `SELECT w.id, w.method_name, w.points, w.usd_cents, w.account, w.status, w.note, w.created_at, w.handled_at, w.credits, COALESCE(w.code, g.code) AS code, g.amount_cents, g.currency, w.auto_note, w.tx_url,
            CASE WHEN w.auto_state = 'sending' AND w.auto_at < now() - interval '3 minutes' THEN 'check' ELSE w.auto_state END AS auto_state,
            w.method_id = (SELECT method_id FROM crypto_settings WHERE key_enc <> '') AS ltc,
            u.email, u.name, u.id AS user_id, u.banned,
            coalesce((SELECT m.logo FROM payout_methods m WHERE m.name = w.method_name ORDER BY m.id LIMIT 1), '') AS logo
     FROM withdrawals w JOIN users u ON u.id = w.user_id LEFT JOIN gift_codes g ON g.withdrawal_id = w.id
     ORDER BY (w.status = 'pending') DESC, w.id DESC LIMIT 300`
  ),
}), { admin: true });
