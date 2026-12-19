import { route, toId, HttpError } from "@/lib/api";
import { one } from "@/lib/db";
import { expireStale } from "@/lib/stats";
import { FIELD_LIMIT } from "@/lib/url";

export const dynamic = "force-dynamic";

/**
 * Everything the user needs to work an accepted task.
 * The target URL and the expected answer are never sent to the browser.
 */
export const GET = route(async (_req, ctx, user) => {
  const id = toId(ctx.params.id);
  await expireStale();
  const o = await one(
    `SELECT o.id, o.status, o.deadline_at, o.attempts,
            (o.searched_at IS NOT NULL) AS searched,
            (o.opened_at IS NOT NULL)   AS opened,
            (o.copied_at IS NOT NULL)   AS copied,
            q.title, q.instructions, q.search_phrase, q.start_url, q.find_prompt
     FROM offers o JOIN quizzes q ON q.id = o.quiz_id
     WHERE o.id = $1 AND o.user_id = $2`,
    [id, user.id]
  );
  if (!o) throw new HttpError(404, "Offer not found.");
  if (o.status !== "in_progress") throw new HttpError(409, "This task is not active.");
  return {
    offer: { id: o.id, deadline_at: o.deadline_at, attempts: o.attempts },
    task: {
      title: o.title,
      instructions: o.instructions,
      searchPhrase: o.search_phrase,
      startUrl: o.start_url,
      findPrompt: o.find_prompt,
      fieldLimit: FIELD_LIMIT,
    },
    checkpoints: { searched: o.searched, opened: o.opened, copied: o.copied },
  };
});
