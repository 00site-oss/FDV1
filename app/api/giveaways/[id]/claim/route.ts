import { route, toId, HttpError } from "@/lib/api";
import { tx } from "@/lib/db";
import { overallScore } from "@/lib/economy";
import { money } from "@/lib/score";

/** Claim a running giveaway once the Overall Score reaches its target. Reward was reserved from savings. */
export const POST = route(async (_req, ctx, user) => {
  if (user.role !== "user") throw new HttpError(403, "Only users can claim giveaways.");
  const id = toId(ctx.params.id);
  return tx(async (q) => {
    const [g] = await q(
      `SELECT id, target_score::float8 AS target_score, reward_cents, max_winners,
              (starts_at <= now() AND ends_at > now()) AS live
       FROM giveaways WHERE id = $1 FOR UPDATE`,
      [id]
    );
    if (!g) throw new HttpError(404, "Giveaway not found.");
    if (!g.live) throw new HttpError(409, "This giveaway is not running.");
    const [w] = await q("SELECT count(*)::int AS n FROM giveaway_claims WHERE giveaway_id = $1", [id]);
    if (w.n >= g.max_winners) throw new HttpError(409, "All rewards for this giveaway have been claimed.");
    const [mine] = await q("SELECT 1 FROM giveaway_claims WHERE giveaway_id = $1 AND user_id = $2", [id, user.id]);
    if (mine) throw new HttpError(409, "You already claimed this giveaway.");
    const score = await overallScore(user.id, q);
    if (score < g.target_score)
      throw new HttpError(409, `Reach an Overall Score of ${g.target_score} first (you have ${score}).`);
    await q("INSERT INTO giveaway_claims (giveaway_id, user_id, reward_cents) VALUES ($1,$2,$3)", [id, user.id, g.reward_cents]);
    return { received: money(g.reward_cents) };
  });
});
