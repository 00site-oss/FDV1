import { countryOf, rememberCountry } from "@/lib/country";
import { rememberNetwork } from "@/lib/guard";
import { route } from "@/lib/api";
import { one } from "@/lib/db";
import { fxFor } from "@/lib/fx";
import { cardInfo } from "@/lib/vgc";
import { rankFor } from "@/lib/rankPerks";
import { wallet } from "@/lib/rewards";
import { access as gameAccess } from "@/lib/game";

export const dynamic = "force-dynamic";

export const GET = route(async (req, _ctx, user) => {
  await rememberCountry(user.id, req);
  if (user.role !== "user") return { user, points: 0, earned: 0, banned: false, completion: 100, credits: 0, gameOpen: false };
  await rememberNetwork(user.id, req);
  const rank = await rankFor(user.id);
  const card = await cardInfo(user.id, rank.tier); // first: a renewal that is due changes the balance
  const [w, u, g, fx] = await Promise.all([wallet(user.id), one("SELECT banned, flag FROM users WHERE id = $1", [user.id]), gameAccess(user.id), fxFor(countryOf(user, req))]);
  return { user, points: w.balance, earned: w.earned, banned: !!u?.banned, flag: u?.banned ? u.flag : "", completion: rank.completion.rate, credits: g.credits, gameOpen: g.open && !u?.banned, card, fx };
});
