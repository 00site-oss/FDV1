import { route, body, toId, HttpError } from "@/lib/api";
import { access } from "@/lib/chatAccess";
import { CHAT_UNLOCK } from "@/lib/rewards";
import { REACTIONS } from "@/lib/chatReactions";
import { one, query } from "@/lib/db";

/** Put a reaction on a message, or take it back when it's already there. */
export const POST = route(async (req, ctx, user) => {
  const id = toId(ctx.params.id);
  const { emoji } = await body<{ emoji?: string }>(req);
  if (!emoji || !REACTIONS.includes(emoji)) throw new HttpError(400, "Pick one of the reactions.");
  const a = await access(user);
  if (!a.unlocked) throw new HttpError(403, `Earn ${CHAT_UNLOCK} points to unlock chat.`);
  if (!a.canPost) throw new HttpError(403, a.reason || "You can't react right now.");
  if (!(await one("SELECT 1 FROM chat_messages WHERE id = $1 AND NOT deleted", [id]))) throw new HttpError(404, "Message not found.");
  const gone = await query("DELETE FROM chat_reactions WHERE message_id = $1 AND user_id = $2 AND emoji = $3 RETURNING 1", [id, user.id, emoji]);
  if (!gone.length) await query("INSERT INTO chat_reactions (message_id, user_id, emoji) VALUES ($1,$2,$3) ON CONFLICT DO NOTHING", [id, user.id, emoji]);
  return { ok: true };
});
