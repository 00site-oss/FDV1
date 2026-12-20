import { route } from "@/lib/api";
import { query } from "@/lib/db";
import { expireStale } from "@/lib/stats";

export const dynamic = "force-dynamic";

export const GET = route(async () => {
  await expireStale();
  return {
    offers: await query(
      `SELECT o.id, o.quiz_id, o.status, o.on_time, o.flagged, o.flag_note, o.submitted_text, o.submitted_drawing, o.text_pct::float8 AS text_pct, o.draw_pct::float8 AS draw_pct, o.score_pct::float8 AS score_pct,
              o.created_at, o.submitted_at, u.email, q.title
       FROM offers o JOIN users u ON u.id = o.user_id JOIN quizzes q ON q.id = o.quiz_id
       ORDER BY o.created_at DESC, o.id DESC LIMIT 200`
    ),
  };
}, { admin: true });
