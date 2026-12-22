import { rememberCountry } from "@/lib/country";
import { route } from "@/lib/api";
import { one } from "@/lib/db";
import { wallet } from "@/lib/rewards";

export const dynamic = "force-dynamic";

export const GET = route(async (req, _ctx, user) => {
  await rememberCountry(user.id, req);
  if (user.role !== "user") return { user, points: 0, earned: 0, banned: false };
  const [w, u] = await Promise.all([wallet(user.id), one("SELECT banned FROM users WHERE id = $1", [user.id])]);
  return { user, points: w.balance, earned: w.earned, banned: !!u?.banned };
});
