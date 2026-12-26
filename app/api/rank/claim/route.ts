import { route, HttpError } from "@/lib/api";
import { tx } from "@/lib/db";
import { SUSPENDED } from "@/lib/guard";
import { perks, rankFor, sunday } from "@/lib/rankPerks";

/** The free Sunday points of a rank: once per member per Sunday. */
export const POST = route(async (_req, _ctx, user) => {
  if (user.role !== "user") throw new HttpError(403, "Members only.");
  return tx(async (q) => {
    const [u] = await q("SELECT banned FROM users WHERE id = $1 FOR UPDATE", [user.id]);
    if (u?.banned) throw new HttpError(403, SUSPENDED);
    const { tier } = await rankFor(user.id, q);
    const points = (await perks(q)).sunday[tier - 1] ?? 0;
    if (!points) throw new HttpError(403, "Your rank doesn't have free Sunday points.");
    const day = sunday();
    if (!day) throw new HttpError(409, "You can claim these on Sunday.");
    if (!(await q("INSERT INTO rank_claims (user_id, day) VALUES ($1,$2) ON CONFLICT DO NOTHING RETURNING day", [user.id, day])).length)
      throw new HttpError(409, "You already claimed this Sunday's points.");
    await q("INSERT INTO points_ledger (user_id, delta, reason, kind) VALUES ($1,$2,'Free Sunday points','bonus')", [user.id, points]);
    return { points };
  });
});
