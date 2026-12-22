import { route } from "@/lib/api";
import { query } from "@/lib/db";
import { minCashout } from "@/lib/rewards";

export const dynamic = "force-dynamic";

/** Real numbers for the public pages. Names are masked to their first letter. */
export const GET = route(async () => {
  const [[t], recent, methods, min] = await Promise.all([
    query(
      `SELECT
         (SELECT count(*)::int FROM users WHERE role = 'user') AS members,
         (SELECT COALESCE(sum(usd_cents),0)::int FROM withdrawals WHERE status = 'paid') AS paid_cents,
         (SELECT count(*)::int FROM offer_conversions WHERE kind = 'credit' AND NOT reversed) AS offers_done`
    ),
    query(
      `SELECT upper(left(COALESCE(NULLIF(u.name,''), u.email), 1)) AS initial, w.usd_cents, w.method_name, w.handled_at
       FROM withdrawals w JOIN users u ON u.id = w.user_id
       WHERE w.status = 'paid' ORDER BY w.handled_at DESC LIMIT 3`
    ),
    query("SELECT name, logo FROM payout_methods WHERE enabled ORDER BY sort, id"),
    minCashout(),
  ]);
  return {
    members: t.members,
    paidCents: t.paid_cents,
    offersDone: t.offers_done,
    minCashout: min, // lowest minimum among the enabled cash-out options
    payoutMethods: methods.map((m) => ({ name: m.name as string, logo: m.logo as string })), // cash-out options the admin has switched on
    recent: recent.map((r) => ({ who: `${r.initial}***`, amountCents: r.usd_cents, method: r.method_name, at: r.handled_at })),
  };
}, { public: true });
