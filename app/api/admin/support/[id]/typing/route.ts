import { route, toId, HttpError } from "@/lib/api";
import { one } from "@/lib/db";
import { setTyping } from "@/lib/support";

/** The admin is typing an answer to this member. */
export const POST = route(async (_req, ctx) => {
  const id = toId(ctx.params.id);
  if (!(await one("SELECT 1 FROM users WHERE id = $1 AND role = 'user'", [id]))) throw new HttpError(404, "User not found.");
  await setTyping(id, true);
}, { admin: true });
