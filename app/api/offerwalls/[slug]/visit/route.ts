import { route, body, HttpError } from "@/lib/api";
import { query, tx } from "@/lib/db";

/**
 * Tells us which offerwall page a member has open, for the Completion rate (lib/rank.ts). `id` is made by the page.
 * Sent when it opens and every minute after, and with `closed` when it closes. Only open pages are stored.
 * `back` = they pressed Back to Earn or the browser's back button: -1% if nothing was credited while it was open.
 */
export const POST = route(async (req, ctx, user) => {
  const b = await body<{ id?: unknown; closed?: boolean; back?: boolean }>(req);
  const id = String(b.id ?? "");
  if (!/^[a-z0-9-]{8,40}$/i.test(id)) throw new HttpError(400, "Bad id.");
  if (user.role !== "user") return;
  if (b.closed)
    return tx(async (q) => {
      const [v] = await q("DELETE FROM offerwall_visits WHERE id = $1 AND user_id = $2 RETURNING offerwall_id, opened_at", [id, user.id]);
      if (v && b.back === true)
        await q(
          `UPDATE users SET early_leaves = early_leaves + 1 WHERE id = $1 AND NOT EXISTS
             (SELECT 1 FROM offer_conversions WHERE user_id = $1 AND offerwall_id = $2 AND kind = 'credit' AND created_at >= $3)`,
          [user.id, v.offerwall_id, v.opened_at]
        );
      return { ok: true };
    });
  await query("DELETE FROM offerwall_visits WHERE user_id = $1 AND seen_at < now() - interval '1 day'", [user.id]);
  await query(
    `INSERT INTO offerwall_visits (id, user_id, offerwall_id) SELECT $1, $2, id FROM offerwalls WHERE slug = $3
     ON CONFLICT (id) DO UPDATE SET seen_at = now() WHERE offerwall_visits.user_id = $2`,
    [id, user.id, ctx.params.slug]
  );
});
