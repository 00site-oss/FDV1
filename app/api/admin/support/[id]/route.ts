import { route, body, toId, HttpError } from "@/lib/api";
import { one } from "@/lib/db";
import { supportText, supportThread } from "@/lib/support";

export const dynamic = "force-dynamic";

/** One member's conversation ([id] is the member's id). */
export const GET = route(async (_req, ctx) => ({ messages: await supportThread(toId(ctx.params.id)) }), { admin: true });

/** Reply to a member. They get a notification. */
export const POST = route(async (req, ctx) => {
  const id = toId(ctx.params.id);
  const text = supportText((await body<{ body?: string }>(req)).body);
  if (!(await one("SELECT 1 FROM users WHERE id = $1 AND role = 'user'", [id]))) throw new HttpError(404, "User not found.");
  const r = await one("INSERT INTO support_messages (user_id, from_staff, body) VALUES ($1, true, $2) RETURNING id", [id, text]);
  return { id: r!.id };
}, { admin: true });
