import { route, body, toId, HttpError } from "@/lib/api";
import { one, query } from "@/lib/db";

/** Ban / mute a user, or adjust their points with a reason. */
export const PATCH = route(async (req, ctx) => {
  const id = toId(ctx.params.id);
  const b = await body<{ banned?: boolean; chat_muted?: boolean; adjust?: number; reason?: string }>(req);
  if (!(await one("SELECT 1 FROM users WHERE id = $1 AND role = 'user'", [id]))) throw new HttpError(404, "User not found.");
  if (typeof b.banned === "boolean") await query("UPDATE users SET banned = $2 WHERE id = $1", [id, b.banned]);
  if (typeof b.chat_muted === "boolean") await query("UPDATE users SET chat_muted = $2 WHERE id = $1", [id, b.chat_muted]);
  if (b.adjust !== undefined) {
    const n = Math.round(Number(b.adjust) * 100) / 100;
    const reason = String(b.reason ?? "").trim().slice(0, 150);
    if (!Number.isFinite(n) || n === 0) throw new HttpError(400, "Enter a points amount (use − to remove).");
    if (!reason) throw new HttpError(400, "Give a reason for the adjustment.");
    await query("INSERT INTO points_ledger (user_id, delta, reason, kind) VALUES ($1,$2,$3,'admin')", [id, n, `Admin: ${reason}`]);
  }
  return { ok: true };
}, { admin: true });
