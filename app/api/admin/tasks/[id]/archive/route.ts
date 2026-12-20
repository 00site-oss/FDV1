import { route, body, toId } from "@/lib/api";
import { query } from "@/lib/db";

export const POST = route(async (req, ctx) => {
  const { archived } = await body<{ archived?: boolean }>(req);
  const on = archived !== false;
  await query(
    "UPDATE quizzes SET archived = $2, archived_at = CASE WHEN $2 THEN now() ELSE NULL END WHERE id = $1",
    [toId(ctx.params.id), on]
  );
  return { ok: true };
}, { admin: true });
