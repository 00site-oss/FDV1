import { SUSPENDED } from "@/lib/guard";
import { route, body, HttpError } from "@/lib/api";
import { one, query, tx } from "@/lib/db";
import { BONUS_MAX_WRONG_PER_HOUR, CODE_RE, normCode } from "@/lib/bonus";

export const dynamic = "force-dynamic";

/** Is there a live code this user hasn't used yet? (drives the NEW tag on the card) */
export const GET = route(async (_req, _ctx, user) => {
  if (user.role !== "user") return { available: false };
  const r = await one(
    `SELECT 1 FROM bonus_codes c
     WHERE c.enabled AND (c.expires_at IS NULL OR c.expires_at > now()) AND (c.user_id IS NULL OR c.user_id = $1)
       AND (c.max_uses = 0 OR (SELECT count(*) FROM bonus_redemptions r WHERE r.code_id = c.id) < c.max_uses)
       AND NOT EXISTS (SELECT 1 FROM bonus_redemptions r WHERE r.code_id = c.id AND r.user_id = $1)
     LIMIT 1`,
    [user.id]
  );
  return { available: !!r };
});

/** Redeem a code: once per user, within its limits. */
export const POST = route(async (req, _ctx, user) => {
  if (user.role !== "user") throw new HttpError(403, "Only users can redeem codes.");
  const code = normCode((await body<{ code?: string }>(req)).code);
  if (!code) throw new HttpError(400, "Enter a bonus code.");

  const wrong = await one(
    "SELECT count(*)::int AS n FROM bonus_attempts WHERE user_id = $1 AND created_at > now() - interval '1 hour'",
    [user.id]
  );
  if ((wrong?.n ?? 0) >= BONUS_MAX_WRONG_PER_HOUR)
    throw new HttpError(429, "Too many wrong codes. Try again in an hour.");

  const fail = async (status: number, msg: string) => {
    await query("INSERT INTO bonus_attempts (user_id) VALUES ($1)", [user.id]);
    throw new HttpError(status, msg);
  };
  if (!CODE_RE.test(code)) return fail(404, "That code doesn't exist.");

  try {
    return await tx(async (q) => {
      const [u] = await q("SELECT banned FROM users WHERE id = $1 FOR UPDATE", [user.id]);
      if (u?.banned) throw new HttpError(403, SUSPENDED);
      const [c] = await q("SELECT * FROM bonus_codes WHERE code = $1 FOR UPDATE", [code]);
      if (!c || !c.enabled || (c.user_id && c.user_id !== user.id)) throw new HttpError(404, "That code doesn't exist.");
      if (c.expires_at && new Date(c.expires_at) <= new Date()) throw new HttpError(410, "That code has expired.");
      const [done] = await q("SELECT 1 FROM bonus_redemptions WHERE code_id = $1 AND user_id = $2", [c.id, user.id]);
      if (done) throw new HttpError(409, "You've already used this code.");
      if (c.max_uses > 0) {
        const [n] = await q("SELECT count(*)::int AS n FROM bonus_redemptions WHERE code_id = $1", [c.id]);
        if (n.n >= c.max_uses) throw new HttpError(410, "This code has been fully used.");
      }
      await q("INSERT INTO bonus_redemptions (code_id, user_id, points) VALUES ($1,$2,$3)", [c.id, user.id, c.points]);
      if (c.reward === "credits") {
        await q("INSERT INTO credit_ledger (user_id, delta, reason, kind) VALUES ($1,$2,$3,'code')", [user.id, c.points, `Code ${c.code}`]);
        return { ok: true, points: 0, credits: c.points, reward: "credits" };
      }
      await q("INSERT INTO points_ledger (user_id, delta, reason, kind) VALUES ($1,$2,$3,'bonus')", [
        user.id, c.points, `Bonus code ${c.code}`,
      ]);
      return { ok: true, points: c.points, credits: 0, reward: "points" };
    });
  } catch (e) {
    if (e instanceof HttpError && e.status === 404) return fail(404, e.message);
    throw e;
  }
});
