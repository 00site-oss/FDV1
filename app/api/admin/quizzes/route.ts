import { route, body, HttpError } from "@/lib/api";
import { query, tx } from "@/lib/db";

export const dynamic = "force-dynamic";

export const GET = route(async () => ({
  quizzes: await query(
    `SELECT q.id, q.title, q.description, q.reward_points, q.time_limit_seconds, q.archived,
            (SELECT count(*)::int FROM questions WHERE quiz_id = q.id) AS question_count,
            (SELECT count(*)::int FROM offers WHERE quiz_id = q.id AND status = 'pending') AS pending,
            (SELECT count(*)::int FROM offers WHERE quiz_id = q.id AND status = 'in_progress') AS in_progress,
            (SELECT count(*)::int FROM offers WHERE quiz_id = q.id AND status = 'completed') AS completed
     FROM quizzes q ORDER BY q.created_at DESC`
  ),
}), { admin: true });

type NewQuiz = {
  title?: string;
  description?: string;
  rewardPoints?: number;
  timeLimitSeconds?: number;
  questions?: { prompt?: string; options?: string[]; correctIndex?: number }[];
};

export const POST = route(async (req) => {
  const b = await body<NewQuiz>(req);
  const title = (b.title ?? "").trim();
  const reward = Math.round(Number(b.rewardPoints ?? 2.5) * 100) / 100;
  const limit = Math.floor(Number(b.timeLimitSeconds ?? 300));
  const qs = b.questions ?? [];
  if (!title) throw new HttpError(400, "Title is required.");
  if (!(reward >= 0 && reward <= 1000)) throw new HttpError(400, "Base pay must be 0–1000 points.");
  if (!(limit >= 30 && limit <= 7200)) throw new HttpError(400, "Time limit must be 30–7200 seconds.");
  if (qs.length < 1) throw new HttpError(400, "Add at least one question.");
  const clean = qs.map((x, i) => {
    const prompt = (x.prompt ?? "").trim();
    const options = (x.options ?? []).map((o) => String(o).trim()).filter(Boolean);
    const c = Number(x.correctIndex);
    if (!prompt) throw new HttpError(400, `Question ${i + 1} needs text.`);
    if (options.length < 2) throw new HttpError(400, `Question ${i + 1} needs at least 2 options.`);
    if (!Number.isInteger(c) || c < 0 || c >= options.length)
      throw new HttpError(400, `Question ${i + 1} needs a correct answer.`);
    return { prompt, options, c };
  });

  const id = await tx(async (q) => {
    const [r] = await q(
      `INSERT INTO quizzes (title, description, reward_points, time_limit_seconds)
       VALUES ($1,$2,$3,$4) RETURNING id`,
      [title, (b.description ?? "").trim(), reward, limit]
    );
    for (let i = 0; i < clean.length; i++)
      await q(
        `INSERT INTO questions (quiz_id, position, prompt, options, correct_index)
         VALUES ($1,$2,$3,$4::jsonb,$5)`,
        [r.id, i, clean[i].prompt, JSON.stringify(clean[i].options), clean[i].c]
      );
    return r.id as number;
  });
  return { id };
}, { admin: true });
