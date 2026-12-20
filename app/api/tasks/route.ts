import { route } from "@/lib/api";
import { query } from "@/lib/db";
import { expireStale } from "@/lib/stats";
import { enforceStanding } from "@/lib/suspension";

export const dynamic = "force-dynamic";

/**
 * Task cards: every open task (until it closes, 1 hour after the admin added it),
 * plus any task the user is working on. `offer_status` is the user's attempt, if any.
 */
export const GET = route(async (_req, _ctx, user) => {
  await expireStale();
  const standing = await enforceStanding(user.id);
  const tasks = await query(
    `SELECT q.id, q.title, q.description, q.time_limit_seconds, q.expires_at,
            o.id AS offer_id, o.status AS offer_status, o.score_pct::float8 AS score_pct
     FROM quizzes q
     LEFT JOIN LATERAL (
       SELECT id, status, score_pct FROM offers
       WHERE quiz_id = q.id AND user_id = $1 AND status <> 'declined'
       ORDER BY created_at DESC LIMIT 1
     ) o ON true
     WHERE q.kind = 'write_draw' AND NOT q.archived
       AND (q.expires_at IS NULL OR q.expires_at > now() OR o.status = 'in_progress')
     ORDER BY q.created_at DESC`,
    [user.id]
  );
  return { tasks, standing };
});
