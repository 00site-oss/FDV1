import { route, body, HttpError } from "@/lib/api";
import { query, tx } from "@/lib/db";

export const dynamic = "force-dynamic";

/**
 * Legacy quizzes = the old multiple-choice quizzes from before browse-and-find tasks
 * (rows in `quizzes` with no search phrase). Their completed results still count toward
 * users' Overall Score (as 100% correct), so the admin can erase them here.
 */
const LEGACY = "SELECT id FROM quizzes WHERE search_phrase IS NULL AND kind IS NULL";

async function summary(q: typeof query) {
  const [counts] = await q(
    `SELECT
       (SELECT count(*)::int FROM quizzes WHERE search_phrase IS NULL AND kind IS NULL) AS quizzes,
       (SELECT count(*)::int FROM offers WHERE quiz_id IN (${LEGACY}) AND status = 'completed') AS completed,
       (SELECT count(*)::int FROM offers WHERE quiz_id IN (${LEGACY})) AS offers,
       (SELECT count(DISTINCT user_id)::int FROM offers
          WHERE quiz_id IN (${LEGACY}) AND status = 'completed') AS users`
  );
  const list = await q(
    `SELECT q.id, q.title, q.created_at,
            (SELECT count(*)::int FROM offers o WHERE o.quiz_id = q.id AND o.status = 'completed') AS completed
     FROM quizzes q WHERE q.search_phrase IS NULL AND q.kind IS NULL ORDER BY q.created_at DESC LIMIT 200`
  );
  return { ...counts, list };
}

export const GET = route(async () => summary(query), { admin: true });

/** Permanently erase every legacy quiz together with its questions and all its results. */
export const POST = route(async (req) => {
  const { confirm } = await body<{ confirm?: string }>(req);
  if (confirm !== "ERASE") throw new HttpError(400, "Type ERASE to confirm.");
  return tx(async (q) => {
    const { list: _list, ...before } = await summary(q);
    // questions and offers are removed by ON DELETE CASCADE
    await q("DELETE FROM quizzes WHERE search_phrase IS NULL AND kind IS NULL");
    return { erased: before };
  });
}, { admin: true });
