import { query } from "./db";

export const GRACE_SECONDS = 120;

/** In-progress quizzes past their deadline (+grace) count as abandoned. */
export async function expireStale() {
  await query(
    `UPDATE offers SET status = 'abandoned', score_pct = 0
     WHERE status = 'in_progress' AND deadline_at + ($1 || ' seconds')::interval < now()`,
    [GRACE_SECONDS]
  );
}
