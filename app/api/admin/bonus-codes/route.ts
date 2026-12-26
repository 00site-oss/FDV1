import { route, body, HttpError } from "@/lib/api";
import { one, query } from "@/lib/db";
import { CODE_RE, normCode } from "@/lib/bonus";

export const dynamic = "force-dynamic";

export const GET = route(async () => ({
  codes: await query(
    `SELECT c.*, (SELECT count(*)::int FROM bonus_redemptions r WHERE r.code_id = c.id) AS uses,
            (SELECT COALESCE(sum(points),0)::int FROM bonus_redemptions r WHERE r.code_id = c.id) AS points_given
     FROM bonus_codes c ORDER BY c.id DESC`
  ),
}), { admin: true });

export const POST = route(async (req) => {
  const b = await body<{ code?: string; points?: number; max_uses?: number; expires_at?: string; reward?: string; preview?: boolean }>(req);
  const reward = b.reward === "credits" ? "credits" : "points";
  const code = normCode(b.code);
  const points = Math.trunc(Number(b.points));
  const maxUses = Math.trunc(Number(b.max_uses ?? 0));
  if (!CODE_RE.test(code)) throw new HttpError(400, "Codes are 3–32 letters, numbers, - or _.");
  if (!(points > 0 && points <= 1_000_000)) throw new HttpError(400, `${reward === "credits" ? "Credits" : "Points"} must be a whole number above 0.`);
  if (reward === "credits" && points > 1000) throw new HttpError(400, "A credits code can give at most 1,000 credits.");
  if (!(maxUses >= 0)) throw new HttpError(400, "Max uses must be 0 (no limit) or more.");
  let expires: Date | null = null;
  if (b.expires_at) {
    expires = new Date(b.expires_at);
    if (isNaN(+expires)) throw new HttpError(400, "That expiry date isn't valid.");
  }
  if (await one("SELECT 1 FROM bonus_codes WHERE code = $1", [code])) throw new HttpError(409, "That code already exists.");
  const row = await one(
    "INSERT INTO bonus_codes (code, points, max_uses, expires_at, reward, preview) VALUES ($1,$2,$3,$4,$5,$6) RETURNING id",
    [code, points, maxUses, expires, reward, b.preview === true]
  );
  return { id: row!.id };
}, { admin: true });
