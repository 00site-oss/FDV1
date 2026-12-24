import { rememberCountry } from "@/lib/country";
import { rememberNetwork } from "@/lib/guard";
import { route } from "@/lib/api";
import { one } from "@/lib/db";
import { wallet } from "@/lib/rewards";
import { access as gameAccess } from "@/lib/game";

export const dynamic = "force-dynamic";

export const GET = route(async (req, _ctx, user) => {
  await rememberCountry(user.id, req);
  if (user.role !== "user") return { user, points: 0, earned: 0, banned: false, credits: 0, gameOpen: false };
  await rememberNetwork(user.id, req);
  const [w, u, g] = await Promise.all([wallet(user.id), one("SELECT banned, flag FROM users WHERE id = $1", [user.id]), gameAccess(user.id)]);
  return { user, points: w.balance, earned: w.earned, banned: !!u?.banned, flag: u?.banned ? u.flag : "", credits: g.credits, gameOpen: g.open && !u?.banned };
});
