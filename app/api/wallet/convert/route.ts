import { route, body, HttpError } from "@/lib/api";
import { tx } from "@/lib/db";
import { scoreBreakdown } from "@/lib/economy";
import { BLOCK, MIN_TO_CONVERT, conversionFor, maxBlocks, money, round2 } from "@/lib/score";

/** Convert Overall Score into money in blocks of 10: user gets $0.07, Admin Savings $0.03 per block. */
export const POST = route(async (req, _ctx, user) => {
  if (user.role !== "user") throw new HttpError(403, "Only users can convert.");
  const { blocks: raw } = await body<{ blocks?: number }>(req);
  const blocks = Number(raw);
  if (!Number.isInteger(blocks) || blocks < 1 || blocks > 1000)
    throw new HttpError(400, `Choose how many blocks of ${BLOCK} points to convert.`);

  return tx(async (q) => {
    await q("SELECT id FROM users WHERE id = $1 FOR UPDATE", [user.id]); // one conversion at a time per user
    const { score } = await scoreBreakdown(user.id, q);
    if (score < MIN_TO_CONVERT)
      throw new HttpError(409, `You need an Overall Score of at least ${MIN_TO_CONVERT} to convert.`);
    const max = maxBlocks(score);
    if (blocks > max)
      throw new HttpError(409, max === 0
        ? "Your Overall Score can't drop to 0, so you need a little more than 10 to convert."
        : `You can convert at most ${max * BLOCK} points right now (your score can't drop to 0).`);
    const c = conversionFor(blocks);
    await q("INSERT INTO conversions (user_id, points, user_cents, admin_cents) VALUES ($1,$2,$3,$4)", [
      user.id, c.points, c.userCents, c.adminCents,
    ]);
    return {
      converted: c.points,
      received: money(c.userCents),
      receivedCents: c.userCents,
      adminCents: c.adminCents,
      score: round2(score - c.points),
    };
  });
});
