import { rememberCountry } from "@/lib/country";
import { rememberNetwork } from "@/lib/guard";
import { route } from "@/lib/api";
import { one } from "@/lib/db";
import { waitText } from "@/lib/rank";
import { perks, rankFor, reached } from "@/lib/rankPerks";
import { wallet } from "@/lib/rewards";
import { access as gameAccess } from "@/lib/game";

export const dynamic = "force-dynamic";

export const GET = route(async (req, _ctx, user) => {
  await rememberCountry(user.id, req);
  if (user.role !== "user") return { user, points: 0, earned: 0, banned: false, completion: 100, credits: 0, gameOpen: false };
  await rememberNetwork(user.id, req);
  const rank = await rankFor(user.id);
  await reached(user.id, rank.tier);
  const [w, u, g, p] = await Promise.all([wallet(user.id), one("SELECT banned, flag FROM users WHERE id = $1", [user.id]), gameAccess(user.id), perks()]);
  return { user, points: w.balance, earned: w.earned, waits: rank.tier ? "" : waitText(p), banned: !!u?.banned, flag: u?.banned ? u.flag : "", completion: rank.completion.rate, credits: g.credits, gameOpen: g.open && !u?.banned };
});
