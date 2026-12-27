import { route, toId, HttpError } from "@/lib/api";
import { chatAccess } from "@/lib/chatAccess";
import { one } from "@/lib/db";
import { rankOf, type RankCounts } from "@/lib/rank";
import { rankCounts } from "@/lib/rankPerks";
import { wallet } from "@/lib/rewards";

export const dynamic = "force-dynamic";

/** The card of someone who wrote in the chat, for people who can use the chat. No email, chargebacks or cash-outs. */
export const GET = route(async (_req, ctx, user) => {
  const id = toId(ctx.params.id);
  if (!(await chatAccess(user)).unlocked) throw new HttpError(403, "Chat isn't open for you yet.");
  const u = await one(
    `SELECT u.role, u.created_at, u.hide_profile, ${rankCounts("u.id")} AS counts,
            (SELECT count(*)::int FROM offer_conversions c WHERE c.user_id = u.id AND c.kind = 'credit' AND NOT c.reversed) AS completed
     FROM users u WHERE u.id = $1 AND u.deleted_at IS NULL AND EXISTS (SELECT 1 FROM chat_messages m WHERE m.user_id = u.id AND NOT m.deleted)`,
    [id]
  );
  if (!u) throw new HttpError(404, "This member isn't in the chat.");
  if (u.role === "admin") return { owner: true };
  if (u.hide_profile && user.id !== id && user.role !== "admin") return { hidden: true };
  const rank = rankOf(u.counts as RankCounts);
  return {
    hidden: u.hide_profile, score: rank.score, completed: u.completed, earned: (await wallet(id)).earned,
    active: rank.missing.active, days: rank.missing.days, joined: u.created_at,
  };
});
