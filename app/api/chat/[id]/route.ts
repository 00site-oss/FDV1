import { route, toId } from "@/lib/api";
import { query } from "@/lib/db";

/** Admin: remove a message. */
export const DELETE = route(async (_req, ctx) => {
  await query("UPDATE chat_messages SET deleted = true WHERE id = $1", [toId(ctx.params.id)]);
  return { ok: true };
}, { admin: true });
