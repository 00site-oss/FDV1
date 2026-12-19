import { route } from "@/lib/api";
import { query } from "@/lib/db";
import { balance } from "@/lib/stats";

export const dynamic = "force-dynamic";

export const GET = route(async (_req, _ctx, user) => {
  const [points, history] = await Promise.all([
    balance(user.id),
    query(
      `SELECT o.id, q.title, o.on_time, o.flagged, o.submitted_at, o.payout
       FROM offers o JOIN quizzes q ON q.id = o.quiz_id
       WHERE o.user_id = $1 AND o.status = 'completed'
       ORDER BY o.submitted_at DESC LIMIT 10`,
      [user.id]
    ),
  ]);
  return { user, points, history };
});
