import { route, HttpError } from "@/lib/api";
import { one } from "@/lib/db";
import { afterOf, FILES_PER_DAY, readMessage, saveMessage, SUPPORT_PER_HOUR, supportThread } from "@/lib/support";

export const dynamic = "force-dynamic";

/** The signed-in member's own conversation with the site team. Poll with ?after=<last id>. */
export const GET = route(async (req, _ctx, user) => {
  if (user.role !== "user") throw new HttpError(403, "Answer members from Admin → Support.");
  return supportThread(user.id, afterOf(req), false);
});

/** Open to every member, also when chat is locked, muted or the account is banned. */
export const POST = route(async (req, _ctx, user) => {
  if (user.role !== "user") throw new HttpError(403, "Answer members from Admin → Support.");
  const message = await readMessage(req);
  const n = await one(
    `SELECT count(*) FILTER (WHERE m.created_at > now() - interval '1 hour')::int AS hour,
            count(*) FILTER (WHERE m.created_at > now() - interval '3 seconds')::int AS now, count(f.id)::int AS files
     FROM support_messages m LEFT JOIN support_files f ON f.message_id = m.id
     WHERE m.user_id = $1 AND NOT m.from_staff AND m.created_at > now() - interval '1 day'`,
    [user.id]
  );
  if (n!.now > 0) throw new HttpError(429, "Slow down a little.");
  if (n!.hour >= SUPPORT_PER_HOUR) throw new HttpError(429, "That's a lot of messages. We'll answer here soon.");
  if (message.file && n!.files >= FILES_PER_DAY) throw new HttpError(429, `You can send ${FILES_PER_DAY} files a day. Please send the rest tomorrow.`);
  return saveMessage(user.id, false, message);
});
