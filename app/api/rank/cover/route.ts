import { route, body, HttpError } from "@/lib/api";
import { tx } from "@/lib/db";
import { SUSPENDED } from "@/lib/guard";
import { covers, perks, rankFor, reached } from "@/lib/rankPerks";

/** The member covers one chargeback or one missed day, so it no longer counts for their rank. Points a partner took back stay taken. */
export const POST = route(async (req, _ctx, user) => {
  if (user.role !== "user") throw new HttpError(403, "Members only.");
  const { kind } = await body<{ kind?: unknown }>(req);
  if (kind !== "chargeback" && kind !== "day") throw new HttpError(400, "Nothing to cover.");
  return tx(async (q) => {
    const [u] = await q("SELECT banned FROM users WHERE id = $1 FOR UPDATE", [user.id]);
    if (u?.banned) throw new HttpError(403, SUSPENDED);
    const c = (await covers(user.id, await perks(q), q))[kind];
    if (!c.left) throw new HttpError(403, kind === "day" ? "You have no missed days left to cover." : "You have no chargeback tokens left.");
    if (!c.open) throw new HttpError(409, kind === "day" ? "You have no missed days." : "You have no chargebacks.");
    await q(`UPDATE users SET ${kind === "day" ? "days_used = days_used" : "tokens_used = tokens_used"} + 1 WHERE id = $1`, [user.id]);
    await reached(user.id, (await rankFor(user.id, q)).tier, q);
    return { ok: true };
  });
});
