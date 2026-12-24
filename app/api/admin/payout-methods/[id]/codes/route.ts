import { route, body, toId, HttpError } from "@/lib/api";
import { one, query } from "@/lib/db";

export const dynamic = "force-dynamic";

const giftcard = async (id: number) => {
  const m = await one("SELECT id, currency, points_per_credit FROM payout_methods WHERE id = $1 AND kind = 'giftcard'", [id]);
  if (!m) throw new HttpError(404, "Gift card not found.");
  return m;
};

/** Claim codes of a gift card: free ones first, then who got the used ones. */
export const GET = route(async (_req, ctx) => {
  const m = await giftcard(toId(ctx.params.id));
  const [stock, codes] = await Promise.all([
    query("SELECT amount_cents, count(*)::int AS n FROM gift_codes WHERE method_id = $1 AND redeemed_at IS NULL GROUP BY 1 ORDER BY 1", [m.id]),
    query(
      `SELECT g.id, g.code, g.amount_cents, g.currency, g.redeemed_at, w.id AS withdrawal_id, u.email
       FROM gift_codes g LEFT JOIN withdrawals w ON w.id = g.withdrawal_id LEFT JOIN users u ON u.id = w.user_id
       WHERE g.method_id = $1 ORDER BY (g.redeemed_at IS NOT NULL), g.redeemed_at DESC, g.id LIMIT 300`,
      [m.id]
    ),
  ]);
  return { stock, codes };
}, { admin: true });

/** Load codes that are all worth the same amount, one per line. Codes that are already there are skipped. */
export const POST = route(async (req, ctx) => {
  const m = await giftcard(toId(ctx.params.id));
  const b = await body<{ amount?: number; codes?: string }>(req);
  const cents = Math.round(Number(b.amount) * 100);
  if (!(cents >= 1 && cents <= 10_000_000)) throw new HttpError(400, "Enter the amount on the card, e.g. 5 or 10.");
  const codes = [...new Set(String(b.codes ?? "").split(/\r?\n/).map((c) => c.trim()).filter(Boolean))];
  if (!codes.length) throw new HttpError(400, "Paste at least one claim code.");
  if (codes.length > 500) throw new HttpError(400, "Add at most 500 codes at a time.");
  if (codes.some((c) => c.length > 200)) throw new HttpError(400, "A code can be at most 200 characters. Put one code on each line.");
  const added = await query(
    `INSERT INTO gift_codes (method_id, code, amount_cents, currency) SELECT $1, c, $2, $3 FROM unnest($4::text[]) WITH ORDINALITY AS t(c, i) ORDER BY i
     ON CONFLICT DO NOTHING RETURNING id`,
    [m.id, cents, m.currency, codes]
  );
  return { added: added.length, skipped: codes.length - added.length };
}, { admin: true });

/** Take out a code nobody has redeemed yet. */
export const DELETE = route(async (req, ctx) => {
  const { codeId } = await body<{ codeId?: number }>(req);
  const gone = await query("DELETE FROM gift_codes WHERE id = $1 AND method_id = $2 AND redeemed_at IS NULL RETURNING id", [toId(String(codeId)), toId(ctx.params.id)]);
  if (!gone.length) throw new HttpError(409, "This code was already redeemed.");
  return { ok: true };
}, { admin: true });
