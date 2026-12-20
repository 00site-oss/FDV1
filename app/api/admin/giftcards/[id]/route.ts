import { route, body, toId, HttpError } from "@/lib/api";
import { one } from "@/lib/db";

/** Mark a pending gift card as sent (with the card code) or rejected (refunds score and savings). */
export const PATCH = route(async (req, ctx) => {
  const b = await body<{ status?: string; code?: string }>(req);
  if (b.status !== "sent" && b.status !== "rejected") throw new HttpError(400, "Bad status.");
  const code = String(b.code ?? "").trim().slice(0, 200) || null;
  if (b.status === "sent" && !code) throw new HttpError(400, "Enter the gift card code you sent.");
  const row = await one(
    `UPDATE gift_cards SET status = $2, code = $3, handled_at = now()
     WHERE id = $1 AND status = 'pending' RETURNING id`,
    [toId(ctx.params.id), b.status, code]
  );
  if (!row) throw new HttpError(409, "This gift card was already handled.");
  return { ok: true };
}, { admin: true });
