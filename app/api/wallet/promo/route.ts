import { route, body, HttpError } from "@/lib/api";
import { tx } from "@/lib/db";
import { money } from "@/lib/score";

/** Redeem the one-time promocode (once per user, while uses remain). Already funded from savings. */
export const POST = route(async (req, _ctx, user) => {
  if (user.role !== "user") throw new HttpError(403, "Only users can redeem codes.");
  const code = String((await body<{ code?: string }>(req)).code ?? "").trim();
  if (!code) throw new HttpError(400, "Enter a code.");
  return tx(async (q) => {
    const [p] = await q("SELECT code, amount_cents, max_uses FROM promocode WHERE id = 1 FOR UPDATE");
    if (!p || p.code.toLowerCase() !== code.toLowerCase()) throw new HttpError(404, "That code isn't valid.");
    const [used] = await q("SELECT count(*)::int AS n FROM promo_redemptions");
    if (used.n >= p.max_uses) throw new HttpError(409, "This code has been fully used.");
    const [mine] = await q("SELECT 1 FROM promo_redemptions WHERE user_id = $1", [user.id]);
    if (mine) throw new HttpError(409, "You already used this code.");
    await q("INSERT INTO promo_redemptions (user_id, amount_cents) VALUES ($1,$2)", [user.id, p.amount_cents]);
    return { received: money(p.amount_cents) };
  });
});
