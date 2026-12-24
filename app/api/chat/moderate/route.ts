import { route, body, HttpError } from "@/lib/api";
import { logMod } from "@/lib/chatAccess";
import { one, query } from "@/lib/db";

type Action = "mute" | "unmute" | "mod" | "unmod";

/**
 * Chat moderation from inside the chat.
 * mute / unmute: owner (admin) or a MOD; a MOD can't mute the owner or another MOD.
 * mod / unmod: owner only.
 */
export const POST = route(async (req, _ctx, user) => {
  const b = await body<{ userId?: number; action?: Action }>(req);
  const action = b.action;
  if (!action || !["mute", "unmute", "mod", "unmod"].includes(action)) throw new HttpError(400, "Unknown action.");
  const targetId = Number(b.userId);
  if (!Number.isInteger(targetId) || targetId <= 0) throw new HttpError(400, "Pick a user.");

  const owner = user.role === "admin";
  let mod = false;
  if (!owner) {
    const me = await one("SELECT chat_role, banned, chat_muted FROM users WHERE id = $1", [user.id]);
    mod = me?.chat_role === "mod" && !me.banned;
  }
  if (!owner && !mod) throw new HttpError(403, "Only the owner and MODs can do that.");
  if ((action === "mod" || action === "unmod") && !owner) throw new HttpError(403, "Only the owner can choose MODs.");

  const t = await one("SELECT id, role, chat_role FROM users WHERE id = $1 AND deleted_at IS NULL", [targetId]);
  if (!t) throw new HttpError(404, "User not found.");
  if (t.role === "admin") throw new HttpError(403, "The owner can't be muted or changed.");
  if (targetId === user.id) throw new HttpError(400, "You can't do that to yourself.");
  if (!owner && t.chat_role === "mod") throw new HttpError(403, "MODs can't mute other MODs.");

  if (action === "mute" || action === "unmute")
    await query("UPDATE users SET chat_muted = $2 WHERE id = $1", [targetId, action === "mute"]);
  else await query("UPDATE users SET chat_role = $2 WHERE id = $1", [targetId, action === "mod" ? "mod" : ""]);
  await logMod(user.id, targetId, action);
  return { ok: true };
});
