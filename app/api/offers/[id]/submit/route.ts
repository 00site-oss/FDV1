import { route, body, toId, HttpError } from "@/lib/api";
import { tx } from "@/lib/db";
import { starsFor } from "@/lib/rating";
import { expireStale } from "@/lib/stats";

export const POST = route(async (req, ctx, user) => {
  const id = toId(ctx.params.id);
  const { answers } = await body<{ answers?: (number | null)[] }>(req);
  if (!Array.isArray(answers)) throw new HttpError(400, "Answers are required.");
  await expireStale();

  return tx(async (q) => {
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
    if (o.reward_points > 0)
      await q("INSERT INTO points_ledger (user_id, delta, reason) VALUES ($1,$2,$3)", [
        user.id, o.reward_points, `Quiz: ${o.title}`,
      ]);
    return { score, total, stars, onTime: o.on_time, reward: o.reward_points };
  });
});
