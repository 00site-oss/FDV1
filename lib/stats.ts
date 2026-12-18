import { query, one } from "./db";
import { computeRating, type RatingInputs } from "./rating";

export const GRACE_SECONDS = 120;

/** In-progress quizzes past their deadline (+grace) count as abandoned. */
export async function expireStale() {
  await query(
    `UPDATE offers SET status = 'abandoned'
     WHERE status = 'in_progress' AND deadline_at + ($1 || ' seconds')::interval < now()`,
    [GRACE_SECONDS]
  );
}

export async function balance(userId: number): Promise<number> {
  const r = await one<{ b: string }>(
    "SELECT COALESCE(SUM(delta),0) AS b FROM points_ledger WHERE user_id = $1",
    [userId]
  );
  return Number(r?.b ?? 0);
}

const num = (v: string | null) => (v === null || v === undefined ? null : Number(v));

export async function ratingInputs(userId: number): Promise<RatingInputs> {
  const r = await one<Record<string, string | null>>(
    `WITH answered AS (
       SELECT status FROM offers
       WHERE user_id = $1 AND status IN ('declined','in_progress','completed','abandoned')
       ORDER BY responded_at DESC NULLS LAST LIMIT 100),
     accepted AS (
       SELECT status FROM offers
       WHERE user_id = $1 AND status IN ('completed','abandoned')
       ORDER BY responded_at DESC LIMIT 100),
     done AS (
       SELECT on_time, flagged, stars FROM offers
       WHERE user_id = $1 AND status = 'completed'
       ORDER BY submitted_at DESC LIMIT 100)
     SELECT
       (SELECT 100.0 * count(*) FILTER (WHERE status <> 'declined') / NULLIF(count(*),0) FROM answered) AS acceptance,
       (SELECT 100.0 * count(*) FILTER (WHERE status = 'completed') / NULLIF(count(*),0) FROM accepted) AS completion,
       (SELECT 100.0 * count(*) FILTER (WHERE on_time) / NULLIF(count(*),0) FROM done) AS on_time,
       (SELECT 100.0 * count(*) FILTER (WHERE NOT flagged) / NULLIF(count(*),0) FROM done) AS quality,
       (SELECT avg(stars) FROM done) AS stars,
       (SELECT count(*) FROM offers WHERE user_id = $1
          AND status IN ('in_progress','completed','abandoned')
          AND responded_at > now() - interval '30 days') AS orders30`,
    [userId]
  );
  return {
    acceptancePct: num(r?.acceptance ?? null),
    completionPct: num(r?.completion ?? null),
    onTimePct: num(r?.on_time ?? null),
    qualityPct: num(r?.quality ?? null),
    customerStars: num(r?.stars ?? null),
    orders30: Number(r?.orders30 ?? 0),
  };
}

export async function ratingFor(userId: number) {
  await expireStale();
  return computeRating(await ratingInputs(userId));
}
