import { route } from "@/lib/api";
import { query } from "@/lib/db";

export const dynamic = "force-dynamic";

/**
 * Real numbers for the landing page (no sign-in). Names are masked to their first letter.
 * "Paid out" counts only gift cards the admin has actually sent.
 */
export const GET = route(async () => {
  const [[t], recent] = await Promise.all([
    query(
      `SELECT
         (SELECT count(*)::int FROM users WHERE role = 'user') AS members,
         (SELECT count(*)::int FROM gift_cards WHERE status = 'sent') AS cards_sent,
         (SELECT COALESCE(sum(amount_cents),0)::int FROM gift_cards WHERE status = 'sent') AS paid_cents,
         (SELECT count(*)::int FROM offers WHERE status = 'completed') AS tasks_done`
    ),
    query(
      `SELECT upper(left(COALESCE(NULLIF(u.name,''), u.email), 1)) AS initial, g.amount_cents, g.handled_at
       FROM gift_cards g JOIN users u ON u.id = g.user_id
       WHERE g.status = 'sent' ORDER BY g.handled_at DESC LIMIT 3`
    ),
  ]);
  return {
    members: t.members,
    cardsSent: t.cards_sent,
    paidCents: t.paid_cents,
    tasksDone: t.tasks_done,
    recent: recent.map((r) => ({ who: `${r.initial}***`, amountCents: r.amount_cents, at: r.handled_at })),
  };
}, { public: true });
