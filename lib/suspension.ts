import { query as defaultQuery } from "./db";
import { PASS_MARK } from "./score";

/**
 * Account Score (daily rule)
 * - Tasks open to everyone for 1 hour after the admin adds them.
 * - Every finished day (Pacific time) on which at least one task was posted is checked:
 *     • the user didn't open the app that day                       → −10
 *     • the user opened it but finished fewer than 2 tasks at 80%+  → −10
 *   (so on a day they're active they may skip tasks, as long as 2 are Correct)
 * - Account Score = 100 − 10 per bad day. 10 bad days (score 0) suspends the account.
 * - Days are counted after the user's start day (signup day, the day this rule began, or the day
 *   an admin approved their appeal, which restarts the score at 100).
 */
export const TASK_OPEN_MINUTES = 60;
export const TIME_ZONE = "America/Los_Angeles";
export const START_ACCOUNT_SCORE = 100;
export const DAY_PENALTY = 10;
export const MAX_BAD_DAYS = 10;
export const REQUIRED_CORRECT_PER_DAY = 2;

type Q = typeof defaultQuery;

/** SQL for "the local calendar day of timestamp X". */
export const localDay = (x: string) => `((${x}) AT TIME ZONE '${TIME_ZONE}')::date`;
const TODAY = localDay("now()");

export type DayCheck = { day: string; loggedIn: boolean; correct: number; ok: boolean };
export type Standing = {
  badDays: number;
  accountScore: number;
  suspended: boolean;
  maxBadDays: number;
  required: number;
  today: { tasksPosted: number; correct: number; loggedIn: boolean };
  recent: DayCheck[]; // checked days, newest first (last 14)
};

/** Records that the user opened the app today. */
export async function touchActivity(userId: number, q: Q = defaultQuery) {
  await q(`INSERT INTO user_activity (user_id, day) VALUES ($1, ${TODAY}) ON CONFLICT DO NOTHING`, [userId]);
}

export async function standing(userId: number, q: Q = defaultQuery): Promise<Standing> {
  const days = await q(
    `WITH u AS (SELECT id, rule_start_day FROM users WHERE id = $1),
     posted AS (
       SELECT DISTINCT ${localDay("t.created_at")} AS day FROM quizzes t, u
       WHERE t.kind = 'write_draw' AND t.expires_at IS NOT NULL
         AND (t.archived_at IS NULL OR t.archived_at > t.expires_at)
         AND ${localDay("t.created_at")} > u.rule_start_day
         AND ${localDay("t.created_at")} < ${TODAY}
     )
     SELECT to_char(p.day, 'YYYY-MM-DD') AS day,
            EXISTS (SELECT 1 FROM user_activity a WHERE a.user_id = $1 AND a.day = p.day) AS logged_in,
            (SELECT count(*)::int FROM offers o
               WHERE o.user_id = $1 AND o.status = 'completed' AND o.score_pct >= $2
                 AND ${localDay("o.submitted_at")} = p.day) AS correct
     FROM posted p ORDER BY p.day DESC`,
    [userId, PASS_MARK]
  );
  const checks: DayCheck[] = days.map((d) => ({
    day: d.day,
    loggedIn: d.logged_in,
    correct: d.correct,
    ok: d.logged_in && d.correct >= REQUIRED_CORRECT_PER_DAY,
  }));
  const badDays = checks.filter((c) => !c.ok).length;

  const [t] = await q(
    `SELECT u.suspended,
            (SELECT count(*)::int FROM quizzes t WHERE t.kind = 'write_draw' AND ${localDay("t.created_at")} = ${TODAY}
               AND t.expires_at IS NOT NULL AND (t.archived_at IS NULL OR t.archived_at > t.expires_at)) AS posted,
            (SELECT count(*)::int FROM offers o WHERE o.user_id = u.id AND o.status = 'completed'
               AND o.score_pct >= $2 AND ${localDay("o.submitted_at")} = ${TODAY}) AS correct,
            EXISTS (SELECT 1 FROM user_activity a WHERE a.user_id = u.id AND a.day = ${TODAY}) AS logged_in
     FROM users u WHERE u.id = $1`,
    [userId, PASS_MARK]
  );
  return {
    badDays,
    accountScore: Math.max(0, START_ACCOUNT_SCORE - DAY_PENALTY * badDays),
    suspended: !!t?.suspended,
    maxBadDays: MAX_BAD_DAYS,
    required: REQUIRED_CORRECT_PER_DAY,
    today: { tasksPosted: t?.posted ?? 0, correct: t?.correct ?? 0, loggedIn: !!t?.logged_in },
    recent: checks.slice(0, 14),
  };
}

/**
 * Records today's visit, works out the Account Score and suspends the account at 10 bad days.
 * Call it on the user's own requests (it counts as "opened the app today").
 */
export async function enforceStanding(userId: number, q: Q = defaultQuery, opts: { visit?: boolean } = { visit: true }) {
  if (opts.visit !== false) await touchActivity(userId, q);
  const s = await standing(userId, q);
  if (s.badDays >= MAX_BAD_DAYS && !s.suspended) {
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
  return (await enforceStanding(userId)).suspended;
}
