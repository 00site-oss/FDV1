import { route, toId, HttpError } from "@/lib/api";
import { one } from "@/lib/db";
import { expireStale } from "@/lib/stats";
import { payContext } from "@/lib/pay";

export const dynamic = "force-dynamic";

/**
 * Polled by the waiting screen.
 * state: waiting (no offer yet) | offered (admin initiated) | in_progress
 * `last` = the user's most recent finished attempt, shown while waiting.
 */
export const GET = route(async (_req, ctx, user) => {
  const taskId = toId(ctx.params.id);
  await expireStale();
  const task = await one(
    `SELECT id, title, description, reward_points, time_limit_seconds
     FROM quizzes WHERE id = $1 AND NOT archived AND search_phrase IS NOT NULL`,
    [taskId]
  );
  if (!task) throw new HttpError(404, "Task not found.");

  const active = await one(
    `SELECT id, status, deadline_at FROM offers
     WHERE quiz_id = $1 AND user_id = $2 AND status IN ('pending','in_progress')`,
    [taskId, user.id]
  );
  const last = await one(
    `SELECT id, status, submitted_at FROM offers
     WHERE quiz_id = $1 AND user_id = $2 AND status IN ('completed','declined','abandoned')
     ORDER BY created_at DESC LIMIT 1`,
    [taskId, user.id]
  );
  const state = !active ? "waiting" : active.status === "pending" ? "offered" : "in_progress";
  return { task, state, offer: active, last, pay: await payContext() };
});
