import { FLY_UNLOCK } from "./chatEmoji";
import { one } from "./db";
import { SUSPENDED } from "./guard";
import { CHAT_TIER } from "./rank";
import { rankFor } from "./rankPerks";
import { wallet } from "./rewards";

export type ChatRole = "owner" | "mod" | "user";

/** What this person can do in the chat. */
export async function chatAccess(user: { id: number; role: string }) {
  if (user.role === "admin") return { unlocked: true, canPost: true, canFly: true, earned: 0, score: 0, reason: "", myRole: "owner" as ChatRole, canDeleteOwn: true };
  const [w, u, rank] = await Promise.all([
    wallet(user.id),
    one("SELECT banned, chat_muted, chat_role, chat_can_delete FROM users WHERE id = $1", [user.id]),
    rankFor(user.id),
  ]);
  const myRole: ChatRole = u?.chat_role === "mod" && !u?.banned ? "mod" : "user";
  const unlocked = rank.tier >= CHAT_TIER || myRole === "mod";
  const reason = u?.banned ? SUSPENDED : u?.chat_muted ? "You've been muted." : "";
  return { unlocked, canPost: unlocked && !reason, canFly: w.earned >= FLY_UNLOCK, earned: w.earned, score: rank.score, reason, myRole, canDeleteOwn: !!u?.chat_can_delete };
}
