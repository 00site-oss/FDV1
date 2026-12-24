import { SUSPENDED } from "./guard";
import { one } from "./db";
import { CHAT_UNLOCK, wallet } from "./rewards";
import { FLY_UNLOCK } from "./chatEmoji";

export type ChatRole = "owner" | "mod" | "user";

/** What a member may do in the chat. */
export async function access(user: { id: number; role: string }) {
  if (user.role === "admin") return { unlocked: true, canPost: true, canFly: true, earned: 0, reason: "", myRole: "owner" as ChatRole, canDeleteOwn: true };
  const [w, u] = await Promise.all([
    wallet(user.id),
    one("SELECT banned, chat_muted, chat_role, chat_can_delete FROM users WHERE id = $1", [user.id]),
  ]);
  const myRole: ChatRole = u?.chat_role === "mod" && !u?.banned ? "mod" : "user";
  const unlocked = w.earned >= CHAT_UNLOCK || myRole === "mod";
  const reason = u?.banned ? SUSPENDED : u?.chat_muted ? "You've been muted." : "";
  return { unlocked, canPost: unlocked && !reason, canFly: w.earned >= FLY_UNLOCK, earned: w.earned, reason, myRole, canDeleteOwn: !!u?.chat_can_delete };
}
