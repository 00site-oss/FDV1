import { route, body, toId, HttpError } from "@/lib/api";
import { tx } from "@/lib/db";
import { payoutFor } from "@/lib/payout";
import { payContext } from "@/lib/pay";
import { expireStale } from "@/lib/stats";
import { checkAndMaybeSuspend } from "@/lib/suspension";
import { FIELD_LIMIT, normalizeText, normalizeUrl } from "@/lib/url";

const MAX_ATTEMPTS = 5;

type Outcome =
  | { ok: true; reward: number; base: number; bonus: number }
  | { ok: false; message: string; attemptsLeft: number };

export const POST = route(async (req, ctx, user) => {
  const id = toId(ctx.params.id);
  const b = await body<{ url?: string; answer?: string }>(req);
  const url = String(b.url ?? "").trim();
  const answer = String(b.answer ?? "").trim();
  if (!url || !answer) throw new HttpError(400, "Fill in both fields.");
  if (url.length > FIELD_LIMIT || answer.length > FIELD_LIMIT)
    throw new HttpError(400, `Each field is limited to ${FIELD_LIMIT} characters.`);
  await expireStale();
  const pay = await payContext();

  // A wrong answer must be *returned* (not thrown) so the attempt counter commits.
  const out: Outcome = await tx(async (q) => {
    const [o] = await q(
      `SELECT o.id, o.status, o.attempts, o.searched_at, o.opened_at, o.copied_at,
              (now() <= o.deadline_at) AS on_time,
              qz.title, qz.reward_points, qz.target_url, qz.find_answer
       FROM offers o JOIN quizzes qz ON qz.id = o.quiz_id
       WHERE o.id = $1 AND o.user_id = $2 FOR UPDATE OF o`,
      [id, user.id]
    );
    if (!o) throw new HttpError(404, "Offer not found.");
    if (o.status !== "in_progress") throw new HttpError(409, "This task can no longer be submitted.");
    if (!o.searched_at || !o.opened_at || !o.copied_at)
      throw new HttpError(409, "Finish all three checkpoints first.");

    const urlOk = normalizeUrl(url) === normalizeUrl(o.target_url);
    const answerOk = normalizeText(answer) === normalizeText(o.find_answer);
    if (!urlOk || !answerOk) {
      const attempts = o.attempts + 1;
      const done = attempts >= MAX_ATTEMPTS;
      await q("UPDATE offers SET attempts = $2, status = $3 WHERE id = $1", [
        id, attempts, done ? "abandoned" : "in_progress",
      ]);
      const what =
        !urlOk && !answerOk ? "Neither the URL nor the answer is correct."
        : !urlOk ? "The URL is not the right page."
        : "The answer is not correct.";
      return {
        ok: false,
        message: done ? `${what} No attempts left, so this task has ended.` : what,
        attemptsLeft: MAX_ATTEMPTS - attempts,
      };
    }

    const base = Number(o.reward_points);
    const payout = payoutFor(base, pay.bonus);
    await q(
      `UPDATE offers SET status = 'completed', submitted_at = now(), on_time = $2,
         submitted_url = $3, submitted_answer = $4,
         base_pay = $5, bonus = $6, payout = $7 WHERE id = $1`,
      [id, o.on_time, url, answer, base, pay.bonus, payout]
    );
    if (payout > 0)
      await q("INSERT INTO points_ledger (user_id, delta, reason) VALUES ($1,$2,$3)", [
        user.id, payout, `Task: ${o.title}`,
      ]);
    return { ok: true, reward: payout, base, bonus: pay.bonus };
  });

  await checkAndMaybeSuspend(user.id);
  if (!out.ok) throw new HttpError(422, out.message);
  return { reward: out.reward, base: out.base, bonus: out.bonus };
});
