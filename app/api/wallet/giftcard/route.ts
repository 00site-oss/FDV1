import { route, HttpError } from "@/lib/api";
import { tx } from "@/lib/db";
import { SAVINGS_LOCK, giftCardTowardCents, savings } from "@/lib/economy";
import { GIFT_CARD_CENTS, giftCardProgress, money } from "@/lib/score";

/**
 * $1 gift card: the user needs $1.00 of earned cash toward it, and Admin Savings must have $1.
 * The card is paid from Admin Savings; the user's score and cash stay as they are.
 */
export const POST = route(async (_req, _ctx, user) => {
  if (user.role !== "user") throw new HttpError(403, "Only users can claim gift cards.");
  return tx(async (q) => {
    await q("SELECT pg_advisory_xact_lock($1)", [SAVINGS_LOCK]);
    await q("SELECT id FROM users WHERE id = $1 FOR UPDATE", [user.id]);
    const p = giftCardProgress(await giftCardTowardCents(user.id, q), (await savings(q)).balanceCents);
    if (p.neededCents > 0)
      throw new HttpError(409, `You need ${money(p.neededCents)} more cash — convert about ${p.pointsToConvert} more points.`);
    if (!p.fundsAvailable) throw new HttpError(409, "Keep going – funds are being collected.");
    const [row] = await q(
      "INSERT INTO gift_cards (user_id, points, amount_cents) VALUES ($1, 0, $2) RETURNING id",
      [user.id, GIFT_CARD_CENTS]
    );
    return { id: row.id, message: "Gift card requested. The admin will send it to you." };
  });
});
