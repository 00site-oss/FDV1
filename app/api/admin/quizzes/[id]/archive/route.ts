import { route, body, toId } from "@/lib/api";
import { query } from "@/lib/db";

export const POST = route(async (req, ctx) => {
  const { archived } = await body<{ archived?: boolean }>(req);
  await query("UPDATE quizzes SET archived = $2 WHERE id = $1", [toId(ctx.params.id), archived !== false]);
  return { ok: true };
}, { admin: true });
