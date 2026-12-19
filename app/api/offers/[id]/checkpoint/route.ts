import { route, body, toId, HttpError } from "@/lib/api";
import { one } from "@/lib/db";
import { expireStale } from "@/lib/stats";
import { normalizeText, normalizeUrl, sameSite, hostOf } from "@/lib/url";

/**
 * Automatic checkpoints, recorded in order:
 *   search → the user typed the required phrase into the search box
 *   open   → the task's website loaded inside the app
 *   copy   → the user copied the address of the correct page
 */
export const POST = route(async (req, ctx, user) => {
  const id = toId(ctx.params.id);
  const { step, value } = await body<{ step?: string; value?: string }>(req);
  const v = String(value ?? "").slice(0, 2000);
  await expireStale();

  const o = await one(
    `SELECT o.id, o.status, (o.searched_at IS NOT NULL) AS searched, (o.opened_at IS NOT NULL) AS opened,
            q.search_phrase, q.start_url, q.target_url
     FROM offers o JOIN quizzes q ON q.id = o.quiz_id
     WHERE o.id = $1 AND o.user_id = $2`,
    [id, user.id]
  );
  if (!o) throw new HttpError(404, "Offer not found.");
  if (o.status !== "in_progress") throw new HttpError(409, "This task is not active.");

  if (step === "search") {
    if (!normalizeText(v).includes(normalizeText(o.search_phrase)))
      throw new HttpError(422, "No results. Type the words from the instructions into the search box.");
    await one("UPDATE offers SET searched_at = COALESCE(searched_at, now()) WHERE id = $1 RETURNING id", [id]);
  } else if (step === "open") {
    if (!o.searched) throw new HttpError(409, "Search first.");
    const host = hostOf(v);
    const allowed = hostOf(o.start_url);
    if (!host || !allowed || !sameSite(host, allowed)) throw new HttpError(422, "That is not the task's website.");
    await one("UPDATE offers SET opened_at = COALESCE(opened_at, now()) WHERE id = $1 RETURNING id", [id]);
  } else if (step === "copy") {
    if (!o.opened) throw new HttpError(409, "Open the website first.");
    if (normalizeUrl(v) !== normalizeUrl(o.target_url))
      throw new HttpError(422, "That is not the page you need. Keep looking and copy the address of the right page.");
    await one("UPDATE offers SET copied_at = COALESCE(copied_at, now()) WHERE id = $1 RETURNING id", [id]);
  } else {
    throw new HttpError(400, "Bad step.");
  }
  return { ok: true, step };
});
