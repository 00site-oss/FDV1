import { route, body, toId } from "@/lib/api";
import { query } from "@/lib/db";

export const PATCH = route(async (req, ctx) => {
  const { active } = await body<{ active?: boolean }>(req);
  await query("UPDATE bonus_events SET active = $2 WHERE id = $1", [toId(ctx.params.id), active !== false]);
  return { ok: true };
}, { admin: true });

export const DELETE = route(async (_req, ctx) => {
  await query("DELETE FROM bonus_events WHERE id = $1", [toId(ctx.params.id)]);
  return { ok: true };
}, { admin: true });
