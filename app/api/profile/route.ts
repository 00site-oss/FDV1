import { route } from "@/lib/api";
import { query } from "@/lib/db";
import { scoreBreakdown } from "@/lib/economy";
import { expireStale } from "@/lib/stats";
import { enforceStanding } from "@/lib/suspension";

export const dynamic = "force-dynamic";

export const GET = route(async (_req, _ctx, user) => {
  await expireStale();
  const [breakdown, standing, history] = await Promise.all([
    scoreBreakdown(user.id),
    enforceStanding(user.id),
    query(
      `SELECT o.id, q.title, o.status, o.on_time, o.flagged,
              COALESCE(o.submitted_at, o.responded_at) AS at,
              CASE WHEN o.status = 'completed' THEN COALESCE(o.score_pct, 1) ELSE 0 END::float8 AS pct
       FROM offers o JOIN quizzes q ON q.id = o.quiz_id
       WHERE o.user_id = $1 AND o.status IN ('completed','abandoned')
       ORDER BY COALESCE(o.submitted_at, o.responded_at) DESC NULLS LAST LIMIT 15`,
      [user.id]
    ),
  ]);
  const appeal = await query(
    "SELECT status, created_at FROM appeals WHERE user_id = $1 ORDER BY id DESC LIMIT 1", [user.id]
  );
  return { user, points: breakdown.score, breakdown, standing, appeal: appeal[0] ?? null, history };
});
