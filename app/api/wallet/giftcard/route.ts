import { route, HttpError } from "@/lib/api";
import { tx } from "@/lib/db";
import { SAVINGS_LOCK, savings, scoreBreakdown } from "@/lib/economy";
import { GIFT_CARD_CENTS, GIFT_CARD_TARGET, giftCardProgress } from "@/lib/score";

/** $1 gift card: needs score above the target AND Admin Savings ≥ $1. Uses the target points. */
export const POST = route(async (_req, _ctx, user) => {
  if (user.role !== "user") throw new HttpError(403, "Only users can claim gift cards.");
  return tx(async (q) => {
    await q("SELECT pg_advisory_xact_lock($1)", [SAVINGS_LOCK]);
    await q("SELECT id FROM users WHERE id = $1 FOR UPDATE", [user.id]);
    const { score } = await scoreBreakdown(user.id, q);
    const sv = await savings(q);
    const p = giftCardProgress(score, sv.balanceCents);
    if (!p.fundsAvailable) throw new HttpError(409, "Keep going – funds are being collected.");
    if (!p.canClaim)
      throw new HttpError(409, p.needed > 0
        ? `You need ${p.needed} more Overall Score points.`
        : "Your Overall Score can't drop to 0 — earn a little more first.");
    const [row] = await q(
      "INSERT INTO gift_cards (user_id, points, amount_cents) VALUES ($1,$2,$3) RETURNING id",
      [user.id, GIFT_CARD_TARGET, GIFT_CARD_CENTS]
    );
    return { id: row.id, message: "Gift card requested. The admin will send it to you." };
  });
});
