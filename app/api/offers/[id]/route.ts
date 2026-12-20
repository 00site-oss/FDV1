import { route, toId, HttpError } from "@/lib/api";
import { one } from "@/lib/db";
import { expireStale } from "@/lib/stats";
import { TEXT_LIMIT } from "@/lib/drawing";

export const dynamic = "force-dynamic";

/**
 * Everything the user needs to work an accepted task.
 * The admin's answer text and drawing are never sent to the browser — only which parts exist.
 */
export const GET = route(async (_req, ctx, user) => {
  const id = toId(ctx.params.id);
  await expireStale();
  const o = await one(
    `SELECT o.id, o.status, o.deadline_at, q.title, q.instructions,
            (q.answer_text IS NOT NULL) AS has_text, (q.answer_drawing IS NOT NULL) AS has_drawing
     FROM offers o JOIN quizzes q ON q.id = o.quiz_id
     WHERE o.id = $1 AND o.user_id = $2 AND q.kind = 'write_draw'`,
    [id, user.id]
  );
  if (!o) throw new HttpError(404, "Offer not found.");
  if (o.status !== "in_progress") throw new HttpError(409, "This task is not active.");
  return {
    offer: { id: o.id, deadline_at: o.deadline_at },
    task: {
      title: o.title,
      instructions: o.instructions,
      hasText: o.has_text,
      hasDrawing: o.has_drawing,
      textLimit: TEXT_LIMIT,
    },
  };
});
