import { route, body, toId, HttpError } from "@/lib/api";
import { tx } from "@/lib/db";
import { starsFor, payoutFor } from "@/lib/rating";
import { payContext } from "@/lib/pay";
import { expireStale } from "@/lib/stats";
import { checkAndMaybeSuspend } from "@/lib/suspension";

export const POST = route(async (req, ctx, user) => {
  const id = toId(ctx.params.id);
  const { answers } = await body<{ answers?: (number | null)[] }>(req);
  if (!Array.isArray(answers)) throw new HttpError(400, "Answers are required.");
  await expireStale();
  const pay = await payContext(user.id); // rank is the one held before this quiz

  const result = await tx(async (q) => {
    const [o] = await q(
      `SELECT o.id, o.status, o.deadline_at, o.quiz_id, qz.title, qz.reward_points,
              (now() <= o.deadline_at) AS on_time
       FROM offers o JOIN quizzes qz ON qz.id = o.quiz_id
       WHERE o.id = $1 AND o.user_id = $2 FOR UPDATE OF o`,
      [id, user.id]
    );
    if (!o) throw new HttpError(404, "Offer not found.");
    if (o.status !== "in_progress") throw new HttpError(409, "This quiz can no longer be submitted.");

    const qs = await q("SELECT correct_index FROM questions WHERE quiz_id = $1 ORDER BY position", [o.quiz_id]);
    const total = qs.length;
    const score = qs.reduce((s: number, r: any, i: number) => s + (answers[i] === r.correct_index ? 1 : 0), 0);
    const stars = starsFor(score, total);

    await q(
      `UPDATE offers SET status = 'completed', submitted_at = now(),
         score = $2, total = $3, stars = $4, on_time = $5 WHERE id = $1`,
      [id, score, total, stars, o.on_time]
    );
    const base = Number(o.reward_points);
    const payout = payoutFor(base, pay.multiplier, pay.bonus);
    await q(
      `UPDATE offers SET base_pay = $2, multiplier = $3, bonus = $4, payout = $5, rank_name = $6 WHERE id = $1`,
      [id, base, pay.multiplier, pay.bonus, payout, pay.rank]
    );
    if (payout > 0)
      await q("INSERT INTO points_ledger (user_id, delta, reason) VALUES ($1,$2,$3)", [
        user.id, payout, `Quiz: ${o.title}`,
      ]);
    return {
      score, total, stars, onTime: o.on_time,
      reward: payout, base, multiplier: pay.multiplier, rank: pay.rank, bonus: pay.bonus,
    };
  });

  // Check suspension after completion is recorded
  await checkAndMaybeSuspend(user.id);

  return result;
});
