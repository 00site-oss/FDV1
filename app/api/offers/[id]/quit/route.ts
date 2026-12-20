import { route, toId, HttpError } from "@/lib/api";
import { one } from "@/lib/db";
import { checkAndMaybeSuspend } from "@/lib/suspension";

/** Leaving after accepting = "unassigning": counts against completion rate. */
export const POST = route(async (_req, ctx, user) => {
  const row = await one(
    `UPDATE offers SET status = 'abandoned', score_pct = 0
     WHERE id = $1 AND user_id = $2 AND status = 'in_progress' RETURNING id`,
    [toId(ctx.params.id), user.id]
  );
  if (!row) throw new HttpError(409, "Nothing to leave.");

  // Check suspension after abandon is recorded
  await checkAndMaybeSuspend(user.id);

  return { ok: true };
});
