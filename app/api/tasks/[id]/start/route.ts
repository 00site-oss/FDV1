import { route, toId, HttpError } from "@/lib/api";
import { tx } from "@/lib/db";
import { enforceStanding } from "@/lib/suspension";

/** Start a task: open to every user from the moment the admin adds it until it closes (1 hour). */
export const POST = route(async (_req, ctx, user) => {
  if (user.role !== "user") throw new HttpError(403, "Only users can take tasks.");
  const id = toId(ctx.params.id);
  const s = await enforceStanding(user.id);
  if (s.suspended) throw new HttpError(403, "Your account is suspended. Send an appeal from your profile.");

  return tx(async (q) => {
    const [t] = await q(
      `SELECT id, (expires_at IS NULL OR expires_at > now()) AS open FROM quizzes
       WHERE id = $1 AND kind = 'write_draw' AND NOT archived`,
      [id]
    );
    if (!t) throw new HttpError(404, "Task not found.");
    if (!t.open) throw new HttpError(409, "This task has closed.");
    await q("SELECT id FROM users WHERE id = $1 FOR UPDATE", [user.id]);
    const [had] = await q("SELECT 1 FROM offers WHERE quiz_id = $1 AND user_id = $2 AND status <> 'declined'", [id, user.id]);
    if (had) throw new HttpError(409, "You already took this task.");
    const [o] = await q(
      `INSERT INTO offers (quiz_id, user_id, status, responded_at, started_at, deadline_at)
       SELECT $1, $2, 'in_progress', now(), now(), now() + (time_limit_seconds || ' seconds')::interval
       FROM quizzes WHERE id = $1 RETURNING id, deadline_at`,
      [id, user.id]
    );
    // Acceptance bonus (×5 on correct percentages) is awarded only once per user.
    await q("UPDATE users SET acceptance_at = now() WHERE id = $1 AND acceptance_at IS NULL", [user.id]);
    return { offer: o };
  });
});
