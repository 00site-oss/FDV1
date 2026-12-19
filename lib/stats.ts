import { query, one } from "./db";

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

/** Share (0-100) of accepted tasks the user finished, or null with no data. Last 100 accepted. */
export async function completionPct(userId: number): Promise<number | null> {
  await expireStale();
  const r = await one<{ pct: string | null }>(
    `WITH accepted AS (
       SELECT status FROM offers
       WHERE user_id = $1 AND status IN ('completed','abandoned')
       ORDER BY responded_at DESC LIMIT 100)
     SELECT 100.0 * count(*) FILTER (WHERE status = 'completed') / NULLIF(count(*),0) AS pct FROM accepted`,
    [userId]
  );
  return r?.pct === null || r?.pct === undefined ? null : Number(r.pct);
}
