import { route, toId, HttpError } from "@/lib/api";
import { logMod } from "@/lib/chatAccess";
import { one, query } from "@/lib/db";

/** Remove a message: the owner (admin) can remove any; a user can remove their own only if the admin allowed it. */
export const DELETE = route(async (_req, ctx, user) => {
  const id = toId(ctx.params.id);
  const m = await one("SELECT user_id FROM chat_messages WHERE id = $1 AND NOT deleted", [id]);
  if (!m) throw new HttpError(404, "Message not found.");
  if (user.role !== "admin") {
    if (m.user_id !== user.id) throw new HttpError(403, "You can only delete your own messages.");
    const u = await one("SELECT chat_can_delete, banned FROM users WHERE id = $1", [user.id]);
    if (!u?.chat_can_delete || u.banned) throw new HttpError(403, "Deleting your messages isn't switched on for your account.");
  }
  const own = m.user_id === user.id;
  await query("UPDATE chat_messages SET deleted = true, deleted_by = $2 WHERE id = $1", [id, own ? "self" : "staff"]);
  if (!own) await logMod(user.id, m.user_id, "delete");
  return { ok: true };
});
