import { route, body, toId, HttpError } from "@/lib/api";
import { one, query } from "@/lib/db";
import { isSuspended } from "@/lib/suspension";

export const POST = route(async (req, ctx, user) => {
  if (await isSuspended(user.id)) throw new HttpError(403, "Your account is suspended. Please submit an appeal from your profile.");

  const id = toId(ctx.params.id);
  const { action } = await body<{ action?: string }>(req);
  if (action !== "accept" && action !== "decline") throw new HttpError(400, "Bad action.");

  const row =
    action === "accept"
      ? await one(
          `UPDATE offers o SET status = 'in_progress', responded_at = now(), started_at = now(),
             deadline_at = now() + (q.time_limit_seconds || ' seconds')::interval
           FROM quizzes q
           WHERE o.id = $1 AND o.user_id = $2 AND o.status = 'pending' AND q.id = o.quiz_id
           RETURNING o.id, o.status, o.deadline_at`,
          [id, user.id]
        )
      : await one(
          `UPDATE offers SET status = 'declined', responded_at = now()
           WHERE id = $1 AND user_id = $2 AND status = 'pending'
           RETURNING id, status`,
          [id, user.id]
        );
  if (!row) throw new HttpError(409, "This offer is no longer available.");
  // Acceptance bonus (×5 on correct percentages) is awarded only once per user.
  if (action === "accept")
    await query("UPDATE users SET acceptance_at = now() WHERE id = $1 AND acceptance_at IS NULL", [user.id]);
  return { offer: row };
});
