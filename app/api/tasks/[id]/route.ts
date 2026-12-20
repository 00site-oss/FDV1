import { route, toId, HttpError } from "@/lib/api";
import { one } from "@/lib/db";
import { expireStale } from "@/lib/stats";
import { enforceStanding } from "@/lib/suspension";

export const dynamic = "force-dynamic";

/** state: open (can start) | in_progress | done (already taken) | closed (time to start is over) */
export const GET = route(async (_req, ctx, user) => {
  const taskId = toId(ctx.params.id);
  await expireStale();
  const task = await one(
    `SELECT id, title, description, time_limit_seconds, expires_at,
            (expires_at IS NULL OR expires_at > now()) AS open
     FROM quizzes WHERE id = $1 AND kind = 'write_draw' AND NOT archived`,
    [taskId]
  );
  if (!task) throw new HttpError(404, "Task not found.");
  const offer = await one(
    `SELECT id, status, deadline_at, score_pct::float8 AS score_pct FROM offers
     WHERE quiz_id = $1 AND user_id = $2 AND status <> 'declined' ORDER BY created_at DESC LIMIT 1`,
    [taskId, user.id]
  );
  const standing = await enforceStanding(user.id);
  const state = offer?.status === "in_progress" ? "in_progress" : offer ? "done" : task.open ? "open" : "closed";
  const { open: _o, ...t } = task;
  return { task: t, state, offer, suspended: standing.suspended };
});
