import { route, toId, HttpError } from "@/lib/api";
import { one, query } from "@/lib/db";

/** Admin starts the quiz: every user gets an Accept/Decline offer. */
export const POST = route(async (_req, ctx) => {
  const id = toId(ctx.params.id);
  const quiz = await one(
    "SELECT id, (SELECT count(*)::int FROM questions WHERE quiz_id = $1) AS n FROM quizzes WHERE id = $1 AND NOT archived",
    [id]
  );
  if (!quiz) throw new HttpError(404, "Quiz not found.");
  if (!quiz.n) throw new HttpError(400, "This quiz has no questions.");
  const rows = await query(
    `INSERT INTO offers (quiz_id, user_id)
     SELECT $1, id FROM users WHERE role = 'user'
     ON CONFLICT DO NOTHING RETURNING id`,
    [id]
  );
  return { offered: rows.length };
}, { admin: true });
