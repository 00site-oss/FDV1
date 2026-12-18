import { route, toId, HttpError } from "@/lib/api";
import { one } from "@/lib/db";
import { expireStale } from "@/lib/stats";
import { payContext } from "@/lib/pay";

export const dynamic = "force-dynamic";

/**
 * Polled by the waiting screen.
 * state: waiting (no offer yet) | offered (admin initiated) | in_progress | idle
 * `last` = the user's most recent finished attempt, shown while waiting.
 */
export const GET = route(async (_req, ctx, user) => {
  const quizId = toId(ctx.params.id);
  await expireStale();
  const quiz = await one(
    `SELECT id, title, description, reward_points, time_limit_seconds,
            (SELECT count(*)::int FROM questions WHERE quiz_id = quizzes.id) AS question_count
     FROM quizzes WHERE id = $1 AND NOT archived`,
    [quizId]
  );
  if (!quiz) throw new HttpError(404, "Quiz not found.");

  const active = await one(
    `SELECT id, status, deadline_at FROM offers
     WHERE quiz_id = $1 AND user_id = $2 AND status IN ('pending','in_progress')`,
    [quizId, user.id]
  );
  const last = await one(
    `SELECT id, status, score, total, stars, on_time, submitted_at FROM offers
     WHERE quiz_id = $1 AND user_id = $2 AND status IN ('completed','declined','abandoned')
     ORDER BY created_at DESC LIMIT 1`,
    [quizId, user.id]
  );
  const state = !active ? "waiting" : active.status === "pending" ? "offered" : "in_progress";
  return { quiz, state, offer: active, last, pay: await payContext(user.id) };
});
