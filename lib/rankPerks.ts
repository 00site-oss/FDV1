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
  'days', (SELECT ${day("now()")} - ${day("ru.created_at")} FROM users ru WHERE ru.id = ${id}),
  'active', count(DISTINCT ${day("rc.created_at")}) FILTER (WHERE rc.kind = 'credit' AND ${day("rc.created_at")} < ${day("now()")}))
  FROM offer_conversions rc WHERE rc.user_id = ${id})`;

export async function rankFor(userId: number, q: Q = defaultQuery) {
  const [r] = await q(`SELECT ${rankCounts("$1::int")} AS counts`, [userId]);
  return rankOf(r.counts as RankCounts);
}

export async function perks(q: Q = defaultQuery): Promise<Perks> {
  const [r] = await q("SELECT perks FROM rank_settings WHERE id = 1");
  return { ...DEFAULT_PERKS, ...(r?.perks ?? {}) };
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
  return { bonus: three(b.bonus, 100, "Extra points (%)"), sunday: three(b.sunday, 10_000, "Sunday points"), codes_from: tier(b.codes_from, 0, 3), preview_from: tier(b.preview_from, 1, 4) };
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
