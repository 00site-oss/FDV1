import { route, body, HttpError } from "@/lib/api";
import { query, one } from "@/lib/db";
import { FIELD_LIMIT, hostOf, normalizeUrl } from "@/lib/url";

export const dynamic = "force-dynamic";

export const GET = route(async () => ({
  tasks: await query(
    `SELECT q.id, q.title, q.description, q.reward_points, q.time_limit_seconds, q.archived,
            q.search_phrase, q.start_url, q.target_url, q.find_prompt, q.find_answer,
            (SELECT count(*)::int FROM offers WHERE quiz_id = q.id AND status = 'pending') AS pending,
            (SELECT count(*)::int FROM offers WHERE quiz_id = q.id AND status = 'in_progress') AS in_progress,
            (SELECT count(*)::int FROM offers WHERE quiz_id = q.id AND status = 'completed') AS completed
     FROM quizzes q WHERE q.search_phrase IS NOT NULL ORDER BY q.created_at DESC`
  ),
}), { admin: true });

type NewTask = {
  title?: string;
  description?: string;
  instructions?: string;
  rewardPoints?: number;
  timeLimitSeconds?: number;
  searchPhrase?: string;
  startUrl?: string;
  targetUrl?: string;
  findPrompt?: string;
  findAnswer?: string;
};

const httpUrl = (v: string, label: string) => {
  if (!normalizeUrl(v)) throw new HttpError(400, `${label} must be a full web address starting with http:// or https://`);
  return v;
};

export const POST = route(async (req) => {
  const b = await body<NewTask>(req);
  const title = (b.title ?? "").trim();
  const searchPhrase = (b.searchPhrase ?? "").trim();
  const targetUrl = (b.targetUrl ?? "").trim();
  const startUrl = (b.startUrl ?? "").trim() || targetUrl;
  const findPrompt = (b.findPrompt ?? "").trim();
  const findAnswer = (b.findAnswer ?? "").trim();
  const reward = Math.round(Number(b.rewardPoints ?? 2.5) * 100) / 100;
  const limit = Math.floor(Number(b.timeLimitSeconds ?? 600));

  if (!title) throw new HttpError(400, "Title is required.");
  if (!searchPhrase) throw new HttpError(400, "The search phrase is required.");
  if (!targetUrl) throw new HttpError(400, "The URL the user must copy is required.");
  httpUrl(targetUrl, "The URL to copy");
  httpUrl(startUrl, "The website to open");
  if (targetUrl.length > FIELD_LIMIT)
    throw new HttpError(400, `The URL to copy must be ${FIELD_LIMIT} characters or fewer, because users paste it into a ${FIELD_LIMIT}-character field.`);
  const sh = hostOf(startUrl), th = hostOf(targetUrl);
  if (!sh || !th || !(th === sh || th.endsWith("." + sh)))
    throw new HttpError(400, "The URL to copy must be on the same website as the website to open.");
  if (!findPrompt) throw new HttpError(400, "Say what the user must find on the website.");
  if (!findAnswer) throw new HttpError(400, "The expected answer is required.");
  if (findAnswer.length > FIELD_LIMIT) throw new HttpError(400, `The answer must be ${FIELD_LIMIT} characters or fewer.`);
  if (!(reward >= 0 && reward <= 1000)) throw new HttpError(400, "Base pay must be 0–1000 points.");
  if (!(limit >= 60 && limit <= 7200)) throw new HttpError(400, "Time limit must be 60–7200 seconds.");

  const row = await one(
    `INSERT INTO quizzes (title, description, instructions, reward_points, time_limit_seconds,
                          search_phrase, start_url, target_url, find_prompt, find_answer)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10) RETURNING id`,
    [title, (b.description ?? "").trim(), (b.instructions ?? "").trim(), reward, limit,
     searchPhrase, startUrl, targetUrl, findPrompt, findAnswer]
  );
  return { id: row!.id };
}, { admin: true });
