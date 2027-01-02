import { HttpError } from "./api";
import { one, query as defaultQuery } from "./db";
import { DEFAULT_PERKS, rankOf, type Perks, type RankCounts } from "./rank";

type Q = typeof defaultQuery;

/** Days (Missing rate, Sunday points) follow the site's own time zone, the same for every member. */
const ZONE = "America/Los_Angeles";
const day = (t: string) => `(${t} AT TIME ZONE '${ZONE}')::date`;

/** SQL: the numbers behind the rank of the member `id`, as JSON (RankCounts). */
export const rankCounts = (id: string) => `(SELECT json_build_object(
  'credited', count(*) FILTER (WHERE rc.kind = 'credit'), 'stayed', count(*) FILTER (WHERE rc.kind = 'credit' AND rc.in_wall),
  'chargebacks', count(*) FILTER (WHERE rc.kind = 'reversal'), 'leaves', (SELECT ru.early_leaves FROM users ru WHERE ru.id = ${id}),
  'tokensUsed', (SELECT ru.tokens_used FROM users ru WHERE ru.id = ${id}), 'daysUsed', (SELECT ru.days_used FROM users ru WHERE ru.id = ${id}),
  'days', (SELECT ${day("now()")} - ${day("ru.created_at")} FROM users ru WHERE ru.id = ${id}),
  'active', count(DISTINCT ${day("rc.created_at")}) FILTER (WHERE rc.kind = 'credit' AND ${day("rc.created_at")} < ${day("now()")}))
  FROM offer_conversions rc WHERE rc.user_id = ${id})`;

export async function rankFor(userId: number, q: Q = defaultQuery) {
  const [r] = await q(`SELECT ${rankCounts("$1::int")} AS counts`, [userId]);
  return rankOf(r.counts as RankCounts);
}

export async function perks(q: Q = defaultQuery): Promise<Perks> {
  const [r] = await q("SELECT perks FROM rank_settings WHERE id = 1");
  const saved = r?.perks ?? {};
  // settings saved before the tokens came (January 2027) still have the old extra points
  return { ...DEFAULT_PERKS, ...saved, ...(saved.tokens ? {} : { bonus: DEFAULT_PERKS.bonus }) };
}

/** Checks what the admin typed. */
export function cleanPerks(b: Partial<Perks>): Perks {
  const three = (v: unknown, max: number, what: string) => {
    if (!Array.isArray(v) || v.length !== 3 || !v.every((n) => typeof n === "number" && Number.isInteger(n) && n >= 0 && n <= max))
      throw new HttpError(400, `${what} must be whole numbers from 0 to ${max.toLocaleString()}.`);
    return v as number[];
  };
  const tier = (v: unknown, min: number, max: number) => {
    if (typeof v !== "number" || !Number.isInteger(v) || v < min || v > max) throw new HttpError(400, "Pick a rank.");
    return v;
  };
  const whole = (v: unknown, min: number, max: number, what: string) => {
    if (typeof v !== "number" || !Number.isInteger(v) || v < min || v > max) throw new HttpError(400, `${what} must be a whole number from ${min} to ${max.toLocaleString()}.`);
    return v;
  };
  return {
    bonus: three(b.bonus, 500, "Extra points (%)"), sunday: three(b.sunday, 10_000, "Sunday points"), tokens: three(b.tokens, 20, "Chargeback tokens"), days: three(b.days, 100, "Missed days"),
    wait: whole(b.wait, 0, 720, "Waiting time (hours)"), wait_big: whole(b.wait_big, 0, 720, "Waiting time (hours)"), big: whole(b.big, 1, 1_000_000, "Points of a big offer"),
    codes_from: tier(b.codes_from, 0, 3), preview_from: tier(b.preview_from, 1, 4),
  };
}

/** Sundays follow the site's own time zone. */
export function sunday(now = new Date()): string | null {
  const weekday = new Intl.DateTimeFormat("en-US", { timeZone: ZONE, weekday: "short" }).format(now);
  return weekday === "Sun" ? new Intl.DateTimeFormat("en-CA", { timeZone: ZONE }).format(now) : null; // YYYY-MM-DD
}

/** What the member can claim: points per Sunday, and whether it's open now. */
export async function sundayClaim(userId: number, tier: number, p: Perks) {
  const points = p.sunday[tier - 1] ?? 0;
  const day = sunday();
  const claimed = !!day && !!(await one("SELECT 1 FROM rank_claims WHERE user_id = $1 AND day = $2", [userId, day]));
  return { points, open: points > 0 && !!day && !claimed, claimed };
}

/** Call when the member's rank is known: remembers the highest one, and points that were waiting arrive once they have a rank. */
export async function reached(userId: number, tier: number, q: Q = defaultQuery) {
  if (!tier) return;
  await q("UPDATE users SET best_tier = $2 WHERE id = $1 AND best_tier < $2", [userId, tier]);
  await q("UPDATE points_ledger SET available_at = now() WHERE user_id = $1 AND available_at > now()", [userId]);
}

/** What the member can cover, once in total: `left` covers, and `open` chargebacks or missed days that still count. */
export async function covers(userId: number, p: Perks, q: Q = defaultQuery) {
  const [u] = await q(`SELECT best_tier, tokens_used, days_used, ${rankCounts("$1::int")} AS counts FROM users WHERE id = $1`, [userId]);
  const c = u.counts as RankCounts;
  const best = Math.max(u.best_tier, rankOf(c).tier);
  return {
    chargeback: { left: Math.max(0, (p.tokens[best - 1] ?? 0) - u.tokens_used), open: Math.max(0, c.chargebacks - u.tokens_used) },
    day: { left: Math.max(0, (p.days[best - 1] ?? 0) - u.days_used), open: rankOf(c).missing.rate },
  };
}
export type Covers = Awaited<ReturnType<typeof covers>>;
