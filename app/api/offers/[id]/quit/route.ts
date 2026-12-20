import { route, toId, HttpError } from "@/lib/api";
import { one } from "@/lib/db";

/** Leaving a started task: it counts as an Error at 0%. */
export const POST = route(async (_req, ctx, user) => {
  const row = await one(
    `UPDATE offers SET status = 'abandoned', score_pct = 0
     WHERE id = $1 AND user_id = $2 AND status = 'in_progress' RETURNING id`,
    [toId(ctx.params.id), user.id]
  );
  if (!row) throw new HttpError(409, "Nothing to leave.");

  return { ok: true };
});
