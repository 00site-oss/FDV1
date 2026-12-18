import { query, one } from "./db";
import { ratingInputs } from "./stats";

const MIN_ACCEPTED_FOR_SUSPENSION = 5;
const COMPLETION_THRESHOLD = 90;

/** Call after offer status changes (submit/quit/expire). Suspends if completion < 90% with enough data. */
export async function checkAndMaybeSuspend(userId: number): Promise<boolean> {
  const inputs = await ratingInputs(userId);
  if (inputs.completionPct === null) return false;

  // Count how many accepted (completed+abandoned) in the window used for the rate
  const count = await one<{ n: string }>(
    `SELECT count(*) AS n FROM offers
     WHERE user_id = $1 AND status IN ('completed','abandoned')`,
    [userId]
  );
  const accepted = Number(count?.n ?? 0);
  if (accepted < MIN_ACCEPTED_FOR_SUSPENSION) return false;

  if (inputs.completionPct < COMPLETION_THRESHOLD) {
    await query(
      `UPDATE users SET suspended = true, suspended_at = COALESCE(suspended_at, now())
       WHERE id = $1 AND role = 'user' AND suspended = false`,
      [userId]
    );
    return true;
  }
  return false;
}

export async function isSuspended(userId: number): Promise<boolean> {
  const r = await one<{ suspended: boolean }>(
    "SELECT suspended FROM users WHERE id = $1",
    [userId]
  );
  return !!r?.suspended;
}
