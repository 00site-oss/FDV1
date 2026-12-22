import { route, body, toId, HttpError } from "@/lib/api";
import { one, query } from "@/lib/db";
import { cleanCountry } from "@/lib/country";

/** Ban / mute a user, or adjust their points with a reason. */
export const PATCH = route(async (req, ctx) => {
  const id = toId(ctx.params.id);
  const b = await body<{ banned?: boolean; chat_muted?: boolean; chat_mod?: boolean; chat_can_delete?: boolean; country?: string; adjust?: number; reason?: string }>(req);
  if (!(await one("SELECT 1 FROM users WHERE id = $1 AND role = 'user'", [id]))) throw new HttpError(404, "User not found.");
  if (typeof b.banned === "boolean") await query("UPDATE users SET banned = $2 WHERE id = $1", [id, b.banned]);
  if (typeof b.chat_muted === "boolean") await query("UPDATE users SET chat_muted = $2 WHERE id = $1", [id, b.chat_muted]);
  if (typeof b.chat_mod === "boolean") await query("UPDATE users SET chat_role = $2 WHERE id = $1", [id, b.chat_mod ? "mod" : ""]);
  if (typeof b.chat_can_delete === "boolean") await query("UPDATE users SET chat_can_delete = $2 WHERE id = $1", [id, b.chat_can_delete]);
  if (b.country !== undefined) {
    const c = cleanCountry(b.country);
    if (b.country && !c) throw new HttpError(400, "Pick a country from the list.");
    await query("UPDATE users SET country = $2 WHERE id = $1", [id, c]);
  }
  if (b.adjust !== undefined) {
    const n = Math.round(Number(b.adjust) * 100) / 100;
    const reason = String(b.reason ?? "").trim().slice(0, 150);
    if (!Number.isFinite(n) || n === 0) throw new HttpError(400, "Enter a points amount (use − to remove).");
    if (!reason) throw new HttpError(400, "Give a reason for the adjustment.");
    await query("INSERT INTO points_ledger (user_id, delta, reason, kind) VALUES ($1,$2,$3,'admin')", [id, n, `Admin: ${reason}`]);
  }
  return { ok: true };
}, { admin: true });
