import { route } from "@/lib/api";
import { query } from "@/lib/db";

export const dynamic = "force-dynamic";

/**
 * Things that happened to the member's account that they didn't do themselves: points from partners,
 * chargebacks, changes by the admin, handled cash-outs and support replies. Built from the existing
 * tables, so nothing has to be written when these events happen.
 */
export const GET = route(async (_req, _ctx, user) => {
  if (user.role !== "user") return { items: [], unread: 0 };
  const rows = await query(
    `WITH ev AS (
       (SELECT 'p' || id AS id, kind, delta::float8 AS amount, reason AS text, created_at AS at
        FROM points_ledger WHERE user_id = $1 AND kind IN ('offer','reversal','admin','rank','card') ORDER BY id DESC LIMIT 20)
       UNION ALL
       (SELECT 'w' || id, status, points::float8, method_name || COALESCE(': ' || note, ''), handled_at
        FROM withdrawals WHERE user_id = $1 AND status <> 'pending' AND handled_at IS NOT NULL
          AND NOT EXISTS (SELECT 1 FROM gift_codes g WHERE g.withdrawal_id = withdrawals.id) -- instant: they were there
        ORDER BY handled_at DESC LIMIT 20)
       UNION ALL
       (SELECT 'c' || user_id, 'card_ready', 0, 'You need it to cash out. Activate it on the Cash out page.', created_at
        FROM vgc_cards WHERE user_id = $1 AND state = 'inactive' AND (SELECT enabled FROM vgc_settings WHERE id = 1))
       UNION ALL
       (SELECT 's' || id, 'support', 0, COALESCE(NULLIF(left(body, 140), ''), 'Sent you a file'), created_at
        FROM support_messages WHERE user_id = $1 AND from_staff ORDER BY id DESC LIMIT 20)
     )
     SELECT ev.*, ev.at > u.notif_seen_at AS unread FROM ev, users u WHERE u.id = $1 ORDER BY ev.at DESC LIMIT 20`,
    [user.id]
  );
  return { items: rows, unread: rows.filter((r) => r.unread).length };
});

/** Mark everything as seen. */
export const POST = route(async (_req, _ctx, user) => {
  await query("UPDATE users SET notif_seen_at = now() WHERE id = $1", [user.id]);
  return { ok: true };
});
