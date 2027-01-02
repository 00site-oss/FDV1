import { route } from "@/lib/api";
import { one, query } from "@/lib/db";
import { countryOf } from "@/lib/country";
import { FROM_POINTS, worksIn } from "@/lib/giftcards";
import { quizSettings } from "@/lib/quiz";
import { waitText } from "@/lib/rank";
import { perks } from "@/lib/rankPerks";
import { minCashout } from "@/lib/rewards";

export const dynamic = "force-dynamic";

/** Real numbers for the public pages. Names are masked to their first letter. */
export const GET = route(async (req, _ctx, user) => {
  const country = countryOf(user, req);
  const [[t], recent, methods, partners, min, quiz, certificate, p] = await Promise.all([
    query(
      `SELECT
         (SELECT count(*)::int FROM users WHERE role = 'user' AND deleted_at IS NULL) AS members,
         (SELECT COALESCE(sum(usd_cents),0)::int FROM withdrawals WHERE status = 'paid') AS paid_cents,
         (SELECT count(*)::int FROM offer_conversions WHERE kind = 'credit' AND NOT reversed) AS offers_done`
    ),
    query(
      `SELECT upper(left(COALESCE(NULLIF(u.name,''), u.email), 1)) AS initial, w.usd_cents, w.method_name, w.handled_at
       FROM withdrawals w JOIN users u ON u.id = w.user_id
       WHERE w.status = 'paid' ORDER BY w.handled_at DESC LIMIT 3`
    ),
    query(`SELECT m.id, m.name, m.logo, m.kind, m.countries, ${FROM_POINTS} AS "from" FROM payout_methods m WHERE m.enabled AND ${worksIn("$1")} ORDER BY m.sort, m.id`, [country]),
    query(`SELECT slug, name, category, description, logo, logo_dark FROM offerwalls
       WHERE enabled AND NOT paused AND app_id <> '' ORDER BY (category = 'surveys') DESC, sort, id`),
    minCashout(country),
    quizSettings(),
    one("SELECT cfn, to_char(issued, 'YYYY-MM-DD') AS issued FROM certificate WHERE id = 1 AND shown AND cfn <> ''"),
    perks(),
  ]);
  return {
    certificate: certificate ?? null, // number for the Authenticity page and the tag
    members: t.members,
    paidCents: t.paid_cents,
    offersDone: t.offers_done,
    minCashout: min, // lowest minimum among the enabled cash-out options
    waits: waitText(p), // how long members without a rank wait for points, "" = not at all
    welcomePoints: quiz.enabled ? quiz.points : 0,
    payoutMethods: methods.filter((m) => m.from !== null).map((m) => ({
      id: m.id as number, name: m.name as string, logo: m.logo as string,
      credits: m.kind === "credits", // pays out game credits, not money
      countries: m.countries as string[], // where it can be used, empty = everywhere
      from: m.from as number, // points needed
    })), // cash-out options the admin has switched on for this country (gift cards only while there are codes)
    partners, // survey and offer partners shown on the Earn page
    recent: recent.map((r) => ({ who: `${r.initial}***`, amountCents: r.usd_cents, method: r.method_name, at: r.handled_at })),
  };
}, { public: true });
