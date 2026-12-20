import { route, body, toId, HttpError } from "@/lib/api";
import { tx } from "@/lib/db";
import { taskPct, isCorrect, round2 } from "@/lib/score";
import { TEXT_LIMIT, matchScore, parseDrawing } from "@/lib/drawing";
import { overallScore } from "@/lib/economy";
import { expireStale } from "@/lib/stats";
import { checkAndMaybeSuspend } from "@/lib/suspension";

/**
 * One submission per task. The text and drawing are compared with the admin's hidden answer;
 * the task % is the average similarity of the parts the admin set (−10% if late).
 */
export const POST = route(async (req, ctx, user) => {
  const id = toId(ctx.params.id);
  const b = await body<{ text?: string; drawing?: unknown }>(req);
  const text = String(b.text ?? "").trim();
  if (text.length > TEXT_LIMIT) throw new HttpError(400, `The text is limited to ${TEXT_LIMIT} characters.`);
  let drawing;
  try {
    drawing = parseDrawing(b.drawing);
  } catch (e) {
    throw new HttpError(400, (e as Error).message);
  }
  await expireStale();

  const out = await tx(async (q) => {
    const [o] = await q(
      `SELECT o.id, o.status, (now() <= o.deadline_at) AS on_time, qz.answer_text, qz.answer_drawing
       FROM offers o JOIN quizzes qz ON qz.id = o.quiz_id
       WHERE o.id = $1 AND o.user_id = $2 AND qz.kind = 'write_draw' FOR UPDATE OF o`,
      [id, user.id]
    );
    if (!o) throw new HttpError(404, "Offer not found.");
    if (o.status !== "in_progress") throw new HttpError(409, "This task can no longer be submitted.");
    if (o.answer_text && !text) throw new HttpError(400, "Write your text first.");
    if (o.answer_drawing && drawing.length === 0) throw new HttpError(400, "Draw in the box first.");

    const m = matchScore({ text: o.answer_text, drawing: o.answer_drawing }, { text, drawing });
    const pct = taskPct(m.similarity, !!o.on_time);
    const textPct = m.textPct === null ? null : round2(m.textPct);
    const drawPct = m.drawPct === null ? null : round2(m.drawPct);
    await q(
      `UPDATE offers SET status = 'completed', submitted_at = now(), on_time = $2,
         submitted_text = $3, submitted_drawing = $4, text_pct = $5, draw_pct = $6, score_pct = $7
       WHERE id = $1`,
      [id, o.on_time, text || null, drawing.length ? JSON.stringify(drawing) : null, textPct, drawPct, pct]
    );
    return { pct, correct: isCorrect(pct), textPct, drawPct, onTime: !!o.on_time };
  });

  await checkAndMaybeSuspend(user.id);
  return { ...out, score: await overallScore(user.id) };
});
