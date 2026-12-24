import { query } from "./db";
import { HttpError } from "./api";
import { COUNTRY_CODES } from "./countryCodes";
import { CURRENCIES } from "./money";

/**
 * Instant gift cards: a payout option of kind 'giftcard' with claim codes the admin has loaded, each worth an amount.
 * Redeeming hands over the oldest free code of the chosen amount and marks it used in the same transaction.
 */
type Run = typeof query;

/** What a code costs in points. g = gift_codes, m = payout_methods. */
const COST = "ceil(g.amount_cents * m.points_per_credit / 100.0)::float8";

/** Points an option starts at; NULL for a gift card without codes. m = payout_methods. */
export const FROM_POINTS = `(CASE m.kind
  WHEN 'giftcard' THEN (SELECT min(${COST}) FROM gift_codes g WHERE g.method_id = m.id AND g.redeemed_at IS NULL)
  WHEN 'credits' THEN greatest(m.min_points, m.points_per_credit) ELSE m.min_points END)::float8`;

/** The amounts of a gift card that can be redeemed right now: [{ cents, points }]. m = payout_methods. */
export const AMOUNTS = `(SELECT COALESCE(json_agg(json_build_object('cents', x.amount_cents, 'points', x.points) ORDER BY x.amount_cents), '[]')
  FROM (SELECT DISTINCT g.amount_cents, ${COST} AS points FROM gift_codes g WHERE g.method_id = m.id AND g.redeemed_at IS NULL) x)`;

/** Options that work in a country. Limited ones stay hidden when the country is unknown. p = the parameter holding it, m = payout_methods. */
export const worksIn = (p: string) => `(m.countries = '{}' OR ${p}::text = ANY(m.countries))`;

/** Takes the next free code of an amount and locks it. null = none left. Call inside a transaction. */
export async function takeCode(q: Run, methodId: number, cents: number) {
  const [g] = await q(
    `SELECT g.id, g.code, g.currency, ${COST} AS points FROM gift_codes g JOIN payout_methods m ON m.id = g.method_id
     WHERE g.method_id = $1 AND g.amount_cents = $2 AND g.redeemed_at IS NULL
     ORDER BY g.id LIMIT 1 FOR UPDATE OF g SKIP LOCKED`,
    [methodId, cents]
  );
  return (g as { id: number; code: string; currency: string; points: number } | undefined) ?? null;
}

export const freeCodes = async (methodId: number) =>
  (await query("SELECT count(*)::int AS n FROM gift_codes WHERE method_id = $1 AND redeemed_at IS NULL", [methodId]))[0].n as number;

export function checkCurrency(v: unknown): string {
  const c = String(v ?? "USD");
  if (!(CURRENCIES as readonly string[]).includes(c)) throw new HttpError(400, "Choose a currency from the list.");
  return c;
}

/** Countries where a reward works, as two-letter codes. Empty = everywhere. */
export function checkCountries(v: unknown): string[] {
  if (!Array.isArray(v)) throw new HttpError(400, "Choose countries from the list.");
  const list = [...new Set(v.map((c) => String(c).toLowerCase()))];
  if (list.some((c) => c === "xx" || !(COUNTRY_CODES as readonly string[]).includes(c))) throw new HttpError(400, "Choose countries from the list.");
  return list;
}
