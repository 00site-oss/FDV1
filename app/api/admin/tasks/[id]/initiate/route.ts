import { route, toId, HttpError } from "@/lib/api";
import { one, query } from "@/lib/db";

/** Admin starts the task: every user gets an Accept/Decline offer. */
export const POST = route(async (_req, ctx) => {
  const id = toId(ctx.params.id);
  const task = await one("SELECT id FROM quizzes WHERE id = $1 AND NOT archived AND search_phrase IS NOT NULL", [id]);
  if (!task) throw new HttpError(404, "Task not found.");
  const rows = await query(
    `INSERT INTO offers (quiz_id, user_id)
     SELECT $1, id FROM users WHERE role = 'user'
     ON CONFLICT DO NOTHING RETURNING id`,
    [id]
  );
  return { offered: rows.length };
}, { admin: true });
