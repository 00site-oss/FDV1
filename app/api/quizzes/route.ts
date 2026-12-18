import { route } from "@/lib/api";
import { query } from "@/lib/db";
import { expireStale } from "@/lib/stats";
import { payContext } from "@/lib/pay";

export const dynamic = "force-dynamic";

/** Offerwall cards. `offer` = the user's current offer for that quiz, if any. */
export const GET = route(async (_req, _ctx, user) => {
  await expireStale();
  const pay = await payContext(user.id);
  return {
    pay,
    quizzes: await query(
      `SELECT q.id, q.title, q.description, q.reward_points, q.time_limit_seconds,
              (SELECT count(*)::int FROM questions WHERE quiz_id = q.id) AS question_count,
              o.id AS offer_id, o.status AS offer_status
       FROM quizzes q
       LEFT JOIN LATERAL (
         SELECT id, status FROM offers
         WHERE quiz_id = q.id AND user_id = $1
         ORDER BY (status IN ('pending','in_progress')) DESC, created_at DESC LIMIT 1
       ) o ON true
       WHERE NOT q.archived
       ORDER BY q.created_at DESC`,
      [user.id]
    ),
  };
});
