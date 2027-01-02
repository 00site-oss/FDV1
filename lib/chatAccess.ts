import { FLY_UNLOCK } from "./chatEmoji";
import { one } from "./db";
import { SUSPENDED } from "./guard";
import { wallet } from "./rewards";

export type ChatRole = "owner" | "mod" | "user";

/** What this person can do in the chat. It is open to every member. */
export async function chatAccess(user: { id: number; role: string }) {
  if (user.role === "admin") return { canPost: true, canFly: true, earned: 0, reason: "", myRole: "owner" as ChatRole, canDeleteOwn: true };
  const [w, u] = await Promise.all([
    wallet(user.id),
    one("SELECT banned, chat_muted, chat_role, chat_can_delete FROM users WHERE id = $1", [user.id]),
  ]);
  const myRole: ChatRole = u?.chat_role === "mod" && !u?.banned ? "mod" : "user";
  const reason = u?.banned ? SUSPENDED : u?.chat_muted ? "You've been muted." : "";
  return { canPost: !reason, canFly: w.earned >= FLY_UNLOCK, earned: w.earned, reason, myRole, canDeleteOwn: !!u?.chat_can_delete };
}
