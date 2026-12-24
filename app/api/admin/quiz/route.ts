import { route, body, HttpError } from "@/lib/api";
import { one, query } from "@/lib/db";
import { cleanQuiz, quizSettings } from "@/lib/quiz";

export const dynamic = "force-dynamic";

/** The quiz, how it went in the last 30 days, and who can't sign up right now. */
export const GET = route(async () => {
  const s = await quizSettings();
  const [on, stats, locked] = await Promise.all([
    one("SELECT enabled FROM quiz_settings WHERE id = 1"),
    one(`SELECT count(*) FILTER (WHERE passed)::int AS passed, count(*) FILTER (WHERE NOT passed)::int AS failed
         FROM quiz_attempts WHERE created_at > now() - interval '30 days'`),
    query(
      `SELECT id, email, score, total, created_at + make_interval(hours => $1) AS until FROM quiz_attempts
       WHERE NOT passed AND created_at > now() - make_interval(hours => $1) ORDER BY id DESC LIMIT 100`,
      [s.wait_hours]
    ),
  ]);
  return { settings: { ...s, enabled: !!on?.enabled }, stats, locked };
}, { admin: true });

export const PUT = route(async (req) => {
  let s;
  try {
    s = cleanQuiz(await body(req));
  } catch (e) {
    throw e instanceof HttpError ? e : new HttpError(400, (e as Error).message);
  }
  await query("UPDATE quiz_settings SET enabled = $1, pass_pct = $2, points = $3, wait_hours = $4, questions = $5 WHERE id = 1",
    [s.enabled, s.pass_pct, s.points, s.wait_hours, JSON.stringify(s.questions)]);
  return { ok: true };
}, { admin: true });

/** Let someone try again now. */
export const DELETE = route(async (req) => {
  const { id } = await body<{ id?: number }>(req);
  if (!Number.isInteger(id)) throw new HttpError(400, "Bad id.");
  const [gone] = await query("DELETE FROM quiz_attempts WHERE id = $1 AND NOT passed RETURNING email, device", [id]);
  if (gone) await query("DELETE FROM quiz_attempts WHERE NOT passed AND (email = $1 OR device = $2)", [gone.email, gone.device]);
  return { ok: true };
}, { admin: true });
