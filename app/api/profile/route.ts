import { route } from "@/lib/api";
import { query } from "@/lib/db";
import { CHAT_UNLOCK, MIN_CASHOUT, wallet } from "@/lib/rewards";

export const dynamic = "force-dynamic";

export const GET = route(async (_req, _ctx, user) => {
  const [w, conversions] = await Promise.all([
    wallet(user.id),
    query(
      `SELECT c.id, o.name AS wall, c.kind, c.points::float8 AS points, c.offer_name, c.reversed, c.created_at
       FROM offer_conversions c JOIN offerwalls o ON o.id = c.offerwall_id
       WHERE c.user_id = $1 ORDER BY c.id DESC LIMIT 30`,
      [user.id]
    ),
  ]);
  return { user, ...w, chatUnlock: CHAT_UNLOCK, minCashout: MIN_CASHOUT, conversions };
});
