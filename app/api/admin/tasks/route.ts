import { route, body, HttpError } from "@/lib/api";
import { query, one } from "@/lib/db";
import { TEXT_LIMIT, isBlank, parseDrawing } from "@/lib/drawing";
import { MISSED_SQL, TASK_OPEN_MINUTES } from "@/lib/suspension";

export const dynamic = "force-dynamic";

export const GET = route(async () => ({
  tasks: await query(
    `SELECT q.id, q.title, q.description, q.instructions, q.time_limit_seconds, q.archived,
            q.answer_text, q.answer_drawing, q.expires_at, (q.expires_at IS NOT NULL AND q.expires_at <= now()) AS expired,
            (SELECT count(*)::int FROM offers WHERE quiz_id = q.id AND status = 'in_progress') AS in_progress,
            (SELECT count(*)::int FROM offers WHERE quiz_id = q.id AND status = 'completed') AS completed,
            (SELECT count(*)::int FROM offers WHERE quiz_id = q.id AND status = 'abandoned') AS abandoned,
            (SELECT count(*)::int FROM users u, quizzes t WHERE t.id = q.id AND u.role = 'user' AND ${MISSED_SQL}) AS missed
     FROM quizzes q WHERE q.kind = 'write_draw' ORDER BY q.created_at DESC`
  ),
}), { admin: true });

type NewTask = {
  title?: string;
  description?: string;
  instructions?: string;
  timeLimitSeconds?: number;
  answerText?: string;
  answerDrawing?: unknown;
};

/** Write & draw task: the admin's text and/or drawing is the hidden answer. */
export const POST = route(async (req) => {
  const b = await body<NewTask>(req);
  const title = (b.title ?? "").trim();
  const instructions = (b.instructions ?? "").trim();
  const answerText = (b.answerText ?? "").trim();
  const limit = Math.floor(Number(b.timeLimitSeconds ?? 600));
  let drawing;
  try {
    drawing = parseDrawing(b.answerDrawing);
  } catch (e) {
    throw new HttpError(400, (e as Error).message);
  }

  if (!title) throw new HttpError(400, "Title is required.");
  if (!instructions) throw new HttpError(400, "Write the instructions the user will see (what to write and draw).");
  if (!answerText && isBlank(drawing)) throw new HttpError(400, "Add the answer text, a drawing, or both.");
  if (answerText.length > TEXT_LIMIT) throw new HttpError(400, `The answer text must be ${TEXT_LIMIT} characters or fewer.`);
  if (!(limit >= 60 && limit <= 7200)) throw new HttpError(400, "Time limit must be 60–7200 seconds.");

  const row = await one(
    `INSERT INTO quizzes (kind, title, description, instructions, reward_points, time_limit_seconds,
                          answer_text, answer_drawing, expires_at)
     VALUES ('write_draw',$1,$2,$3,0,$4,$5,$6, now() + ($7 || ' minutes')::interval) RETURNING id, expires_at`,
    [title, (b.description ?? "").trim(), instructions, limit,
     answerText || null, isBlank(drawing) ? null : JSON.stringify(drawing), String(TASK_OPEN_MINUTES)]
  );
  return { id: row!.id, expires_at: row!.expires_at };
}, { admin: true });
