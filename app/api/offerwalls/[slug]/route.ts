import { SUSPENDED } from "@/lib/guard";
import { route, HttpError } from "@/lib/api";
import { query, one } from "@/lib/db";
import { RANKS } from "@/lib/rank";
import { rankFor } from "@/lib/rankPerks";
import { wallUrl, type Offerwall } from "@/lib/offerwalls";

export const dynamic = "force-dynamic";

/** The signed wall link for the signed-in user. */
export const GET = route(async (_req, ctx, user) => {
  if (user.role !== "user") throw new HttpError(403, "Use a user account to open offerwalls.");
  const u = await one("SELECT banned FROM users WHERE id = $1", [user.id]);
  if (u?.banned) throw new HttpError(403, SUSPENDED);
  const [w] = (await query("SELECT * FROM offerwalls WHERE slug = $1 AND enabled AND NOT paused AND app_id <> ''", [ctx.params.slug])) as Offerwall[];
  if (!w) throw new HttpError(404, "This offerwall isn't available.");
  if (w.min_tier > 0 && (await rankFor(user.id)).tier < w.min_tier)
    throw new HttpError(403, `${w.name} opens from ${RANKS[w.min_tier - 1].name} rank. See your rank in your Profile.`);
  return { name: w.name, category: w.category, description: w.description, url: wallUrl(w, user) };
});
