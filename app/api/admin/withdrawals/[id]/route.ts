import { route, body, toId, HttpError } from "@/lib/api";
import { tx } from "@/lib/db";
import { randomInt } from "crypto";

const ABC = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
const newCode = () => "FLYC" + Array.from({ length: 10 }, () => ABC[randomInt(ABC.length)]).join("");

/** Mark a cash-out paid, or reject it (the points go back to the user). */
export const PATCH = route(async (req, ctx) => {
  const id = toId(ctx.params.id);
  const b = await body<{ status?: string; note?: string }>(req);
  if (b.status !== "paid" && b.status !== "rejected") throw new HttpError(400, "Choose paid or rejected.");
  const note = String(b.note ?? "").trim().slice(0, 300) || null;
  return tx(async (q) => {
    const [w] = await q("SELECT id, user_id, points, status, credits, auto_state = 'sending' AND auto_at > now() - interval '3 minutes' AS busy FROM withdrawals WHERE id = $1 FOR UPDATE", [id]);
    if (!w) throw new HttpError(404, "Request not found.");
    if (w.status !== "pending") throw new HttpError(409, "This request was already handled.");
    if (w.busy) throw new HttpError(409, "LTC is being sent for this request right now. Look again in a few minutes.");
    if (b.status === "paid" && w.credits > 0) {
      // credits cash-out: make a one-time code only this user can redeem
      let code = newCode();
      while ((await q("SELECT 1 FROM bonus_codes WHERE code = $1", [code])).length) code = newCode();
      await q("INSERT INTO bonus_codes (code, points, max_uses, reward, user_id) VALUES ($1,$2,1,'credits',$3)", [code, w.credits, w.user_id]);
      await q("UPDATE withdrawals SET status = 'paid', code = $2, note = $3, handled_at = now() WHERE id = $1", [id, code, note]);
      return { ok: true, code };
    }
    await q("UPDATE withdrawals SET status = $2, note = $3, handled_at = now() WHERE id = $1", [id, b.status, note]);
    if (b.status === "rejected")
      await q("INSERT INTO points_ledger (user_id, delta, reason, kind) VALUES ($1,$2,$3,'refund')", [
        w.user_id, w.points, `Cash out #${id} rejected — points returned`,
      ]);
    return { ok: true };
  });
}, { admin: true });
