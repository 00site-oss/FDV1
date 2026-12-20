import { route, body, toId, HttpError } from "@/lib/api";
import { query, one } from "@/lib/db";

export const POST = route(async (req, ctx, user) => {
  const id = toId(ctx.params.id);
  const { action } = await body<{ action?: string }>(req);
  if (action !== "approve" && action !== "reject") throw new HttpError(400, "Bad action.");

  const appeal = await one("SELECT user_id, status FROM appeals WHERE id = $1", [id]);
  if (!appeal) throw new HttpError(404, "Appeal not found.");
  if (appeal.status !== "pending") throw new HttpError(409, "Already reviewed.");

  await query(
    `UPDATE appeals SET status = $2, reviewed_at = now(), reviewer_id = $3 WHERE id = $1`,
    [id, action === "approve" ? "approved" : "rejected", user.id]
  );

  if (action === "approve") {
    await query(
      // approval restarts the Account Score at 100 (only days after today are checked)
      `UPDATE users SET suspended = false, suspended_at = NULL,
         rule_start_day = (now() AT TIME ZONE 'America/Los_Angeles')::date WHERE id = $1`,
      [appeal.user_id]
    );
  }

  return { ok: true };
}, { admin: true });
