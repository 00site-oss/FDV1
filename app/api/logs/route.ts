import { route } from "@/lib/api";
import { query } from "@/lib/db";
import { renewDue } from "@/lib/vgc";

export const dynamic = "force-dynamic";

const TYPES = ["earned", "cashout", "chargeback"];

/**
 * The activity LIVE line on every page: who earned, who was paid, and chargebacks.
 * ?show=all | earned | cashout | chargeback | mine
 * Private: chargebacks, unfinished cash-outs and bonus/game points are only returned to the member they
 * belong to (the admin sees all chargebacks). Members without a name show as "Member 12", never by email.
 * Members who hide their profile show as "M***" to everyone but themselves and the admin.
 * Visitors only get points earned with partners and paid cash-outs, without names.
 */
export const GET = route(async (req, _ctx, user) => {
  await renewDue().catch((e) => console.error("Card renewals:", e)); // every page asks for this list, so it doubles as the clock
  const show = new URL(req.url).searchParams.get("show") ?? "all";
  const mine = !!user && show === "mine";
  const type = TYPES.includes(show) ? show : null;
  const rows = await query(
    `WITH ev AS (
       (SELECT 'e' || c.id AS id, 'earned' AS type, c.user_id, o.name AS what, c.points::float8 AS points, 0 AS cents, 0 AS credits, false AS pending, c.created_at AS at
        FROM offer_conversions c JOIN offerwalls o ON o.id = c.offerwall_id
        WHERE c.kind = 'credit' AND (NOT $2 OR c.user_id = $1) ORDER BY c.id DESC LIMIT 60)
       UNION ALL
       (SELECT 'r' || c.id, 'chargeback', c.user_id, o.name, abs(c.points)::float8, 0, 0, false, c.created_at
        FROM offer_conversions c JOIN offerwalls o ON o.id = c.offerwall_id
        WHERE c.kind = 'reversal' AND (c.user_id = $1 OR ($3 AND NOT $2)) ORDER BY c.id DESC LIMIT 60)
       UNION ALL
       (SELECT 'w' || w.id, 'cashout', w.user_id, w.method_name, w.points::float8, w.usd_cents, w.credits, w.status = 'pending', COALESCE(w.handled_at, w.created_at)
        FROM withdrawals w
        WHERE (w.status = 'paid' AND (NOT $2 OR w.user_id = $1)) OR (w.status = 'pending' AND w.user_id = $1)
        ORDER BY COALESCE(w.handled_at, w.created_at) DESC LIMIT 60)
       UNION ALL
       (SELECT 'b' || l.id, 'earned', l.user_id, CASE l.kind WHEN 'game' THEN 'Game win' ELSE CASE WHEN l.reason = 'Free Sunday points' THEN 'Sunday points' WHEN l.reason LIKE 'Welcome quiz%' THEN 'Welcome quiz' ELSE 'Bonus code' END END, l.delta::float8, 0, 0, false, l.created_at
        FROM points_ledger l WHERE l.user_id = $1 AND l.kind IN ('bonus','game') ORDER BY l.id DESC LIMIT 60)
     )
     SELECT ev.id, ev.type, ev.what, ev.points, ev.cents, ev.credits, ev.pending, ev.at, ev.user_id = $1 AS me,
            CASE WHEN u.hide_profile AND u.id <> $1 AND NOT $3 THEN COALESCE(left(NULLIF(trim(u.name), ''), 1), 'Member ') || '***'
                 ELSE COALESCE(NULLIF(u.name, ''), 'Member ' || u.id) END AS name
     FROM ev JOIN users u ON u.id = ev.user_id
     WHERE (NOT u.banned OR u.id = $1) AND ($4::text IS NULL OR ev.type = $4)
     ORDER BY ev.at DESC LIMIT 30`,
    [user?.id ?? 0, mine, user?.role === "admin", type]
  );
  return { logs: user ? rows : rows.map((r, i) => ({ ...r, id: `v${i}`, name: "A member" })) };
}, { public: true });
