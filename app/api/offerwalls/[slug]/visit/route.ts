import { route, body, HttpError } from "@/lib/api";
import { query } from "@/lib/db";

/**
 * Tells us which offerwall page a member has open, for the Completion rate (lib/rank.ts). `id` is made by the page.
 * Sent when it opens and every minute after, and with `closed` when it closes. Only open pages are stored.
 */
export const POST = route(async (req, ctx, user) => {
  const b = await body<{ id?: unknown; closed?: boolean }>(req);
  const id = String(b.id ?? "");
  if (!/^[a-z0-9-]{8,40}$/i.test(id)) throw new HttpError(400, "Bad id.");
  if (user.role !== "user") return;
  if (b.closed) return void (await query("DELETE FROM offerwall_visits WHERE id = $1 AND user_id = $2", [id, user.id]));
  await query("DELETE FROM offerwall_visits WHERE user_id = $1 AND seen_at < now() - interval '1 day'", [user.id]);
  await query(
    `INSERT INTO offerwall_visits (id, user_id, offerwall_id) SELECT $1, $2, id FROM offerwalls WHERE slug = $3
     ON CONFLICT (id) DO UPDATE SET seen_at = now() WHERE offerwall_visits.user_id = $2`,
    [id, user.id, ctx.params.slug]
  );
});
