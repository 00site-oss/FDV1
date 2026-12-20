import { query as defaultQuery } from "./db";

/**
 * Account Score: starts at 100; every task the user misses costs 10.
 * A task is missed when it closes (1 hour after the admin added it) and the user never started it.
 * 10 missed tasks (Account Score 0) suspends the account until an admin approves an appeal,
 * which restarts the Account Score at 100.
 */
export const TASK_OPEN_MINUTES = 60;
export const START_ACCOUNT_SCORE = 100;
export const SKIP_PENALTY = 10;
export const MAX_SKIPS = 10;

type Q = typeof defaultQuery;

/** SQL condition: task `t` was missed by user `u`. */
export const MISSED_SQL = `
  t.kind = 'write_draw'
  AND t.expires_at IS NOT NULL AND t.expires_at <= now()
  AND t.created_at >= u.created_at
  AND t.expires_at > COALESCE(u.skips_reset_at, '-infinity'::timestamptz)
  AND (t.archived_at IS NULL OR t.archived_at > t.expires_at)
  AND NOT EXISTS (SELECT 1 FROM offers o WHERE o.quiz_id = t.id AND o.user_id = u.id
                  AND o.status IN ('in_progress','completed','abandoned'))`;

export type Standing = { skips: number; accountScore: number; suspended: boolean; maxSkips: number };

export async function standing(userId: number, q: Q = defaultQuery): Promise<Standing> {
  const [r] = await q(
    `SELECT u.suspended, (SELECT count(*)::int FROM quizzes t WHERE ${MISSED_SQL}) AS skips
     FROM users u WHERE u.id = $1`,
    [userId]
  );
  const skips = r?.skips ?? 0;
  return {
    skips,
    accountScore: Math.max(0, START_ACCOUNT_SCORE - SKIP_PENALTY * skips),
    suspended: !!r?.suspended,
    maxSkips: MAX_SKIPS,
  };
}

/** Works out missed tasks and suspends the account at 10. Call before anything that depends on it. */
export async function enforceSkips(userId: number, q: Q = defaultQuery): Promise<Standing> {
  const s = await standing(userId, q);
  if (s.skips >= MAX_SKIPS && !s.suspended) {
    const rows = await q(
      `UPDATE users SET suspended = true, suspended_at = COALESCE(suspended_at, now())
       WHERE id = $1 AND role = 'user' AND suspended = false RETURNING id`,
      [userId]
    );
    if (rows.length) s.suspended = true;
  }
  return s;
}

export async function isSuspended(userId: number): Promise<boolean> {
  return (await enforceSkips(userId)).suspended;
}
