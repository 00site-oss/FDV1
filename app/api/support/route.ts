import { route, body, HttpError } from "@/lib/api";
import { one } from "@/lib/db";
import { SUPPORT_PER_HOUR, supportText, supportThread } from "@/lib/support";

export const dynamic = "force-dynamic";

/** The signed-in member's own conversation with the site team. Poll with ?after=<last id>. */
export const GET = route(async (req, _ctx, user) => {
  if (user.role !== "user") throw new HttpError(403, "Answer members from Admin → Support.");
  const after = Number(new URL(req.url).searchParams.get("after") ?? 0) || 0;
  return { messages: await supportThread(user.id, after) };
});

/** Open to every member, also when chat is locked, muted or the account is banned. */
export const POST = route(async (req, _ctx, user) => {
  if (user.role !== "user") throw new HttpError(403, "Answer members from Admin → Support.");
  const text = supportText((await body<{ body?: string }>(req)).body);
  const n = await one(
    `SELECT count(*)::int AS hour, count(*) FILTER (WHERE created_at > now() - interval '3 seconds')::int AS now
     FROM support_messages WHERE user_id = $1 AND NOT from_staff AND created_at > now() - interval '1 hour'`,
    [user.id]
  );
  if (n!.now > 0) throw new HttpError(429, "Slow down a little.");
  if (n!.hour >= SUPPORT_PER_HOUR) throw new HttpError(429, "That's a lot of messages. We'll answer here soon.");
  const r = await one("INSERT INTO support_messages (user_id, body) VALUES ($1,$2) RETURNING id", [user.id, text]);
  return { id: r!.id };
});
