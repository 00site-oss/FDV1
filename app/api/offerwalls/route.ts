import { route } from "@/lib/api";
import { query } from "@/lib/db";
import { rankFor } from "@/lib/rankPerks";

export const dynamic = "force-dynamic";

/** Walls for the Earn page (no secrets, no links). `paused` ones are shown as disabled, `locked` ones need a higher rank. */
export const GET = route(async (_req, _ctx, user) => {
  const [{ tier }, walls] = await Promise.all([rankFor(user.id), query(
    `SELECT slug, name, category, description, logo, logo_dark, is_new, paused, min_tier FROM offerwalls
     WHERE paused OR (enabled AND app_id <> '') ORDER BY paused, sort, id`
  )]);
  return { offerwalls: walls.map((w) => ({ ...w, locked: user.role === "user" && tier < w.min_tier })) };
});
