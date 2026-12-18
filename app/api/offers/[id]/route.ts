import { route, toId, HttpError } from "@/lib/api";
import { one, query } from "@/lib/db";
import { expireStale } from "@/lib/stats";

export const dynamic = "force-dynamic";

/** Questions (without answers) for an accepted, in-progress offer. */
export const GET = route(async (_req, ctx, user) => {
  const id = toId(ctx.params.id);
  await expireStale();
  const offer = await one(
    `SELECT o.id, o.status, o.deadline_at, q.id AS quiz_id, q.title
     FROM offers o JOIN quizzes q ON q.id = o.quiz_id
     WHERE o.id = $1 AND o.user_id = $2`,
    [id, user.id]
  );
  if (!offer) throw new HttpError(404, "Offer not found.");
  if (offer.status !== "in_progress") throw new HttpError(409, "This quiz is not active.");
  const questions = await query(
    "SELECT id, prompt, options FROM questions WHERE quiz_id = $1 ORDER BY position",
    [offer.quiz_id]
  );
  return { offer, questions };
});
