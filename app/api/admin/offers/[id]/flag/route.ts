import { route, body, toId, HttpError } from "@/lib/api";
import { one } from "@/lib/db";

/** Flagging a completed quiz = "reported issue": lowers the user's quality rate. */
export const POST = route(async (req, ctx) => {
  const b = await body<{ flagged?: boolean; note?: string }>(req);
  const row = await one(
    `UPDATE offers SET flagged = $2, flag_note = $3
     WHERE id = $1 AND status = 'completed' RETURNING id`,
    [toId(ctx.params.id), b.flagged !== false, (b.note ?? "").trim().slice(0, 300) || null]
  );
  if (!row) throw new HttpError(404, "Completed quiz not found.");
  return { ok: true };
}, { admin: true });
