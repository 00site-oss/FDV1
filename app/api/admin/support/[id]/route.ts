import { route, toId, HttpError } from "@/lib/api";
import { one } from "@/lib/db";
import { afterOf, readMessage, saveMessage, supportThread } from "@/lib/support";

export const dynamic = "force-dynamic";

/** One member's conversation ([id] is the member's id). Poll with ?after=<last id>. */
export const GET = route(async (req, ctx) => supportThread(toId(ctx.params.id), afterOf(req), true), { admin: true });

/** Reply to a member. They get a notification. */
export const POST = route(async (req, ctx) => {
  const id = toId(ctx.params.id);
  const message = await readMessage(req);
  if (!(await one("SELECT 1 FROM users WHERE id = $1 AND role = 'user'", [id]))) throw new HttpError(404, "User not found.");
  return saveMessage(id, true, message);
}, { admin: true });
