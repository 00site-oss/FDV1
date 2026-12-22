import { route, body, toId, HttpError } from "@/lib/api";
import { tx } from "@/lib/db";

/** Mark a cash-out paid, or reject it (the points go back to the user). */
export const PATCH = route(async (req, ctx) => {
  const id = toId(ctx.params.id);
  const b = await body<{ status?: string; note?: string }>(req);
  if (b.status !== "paid" && b.status !== "rejected") throw new HttpError(400, "Choose paid or rejected.");
  const note = String(b.note ?? "").trim().slice(0, 300) || null;
  return tx(async (q) => {
    const [w] = await q("SELECT id, user_id, points, status FROM withdrawals WHERE id = $1 FOR UPDATE", [id]);
    if (!w) throw new HttpError(404, "Request not found.");
    if (w.status !== "pending") throw new HttpError(409, "This request was already handled.");
    await q("UPDATE withdrawals SET status = $2, note = $3, handled_at = now() WHERE id = $1", [id, b.status, note]);
    if (b.status === "rejected")
      await q("INSERT INTO points_ledger (user_id, delta, reason, kind) VALUES ($1,$2,$3,'refund')", [
        w.user_id, w.points, `Cash out #${id} rejected — points returned`,
      ]);
    return { ok: true };
  });
}, { admin: true });
