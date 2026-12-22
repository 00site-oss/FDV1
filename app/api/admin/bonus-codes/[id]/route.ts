import { route, body, toId, HttpError } from "@/lib/api";
import { one, query } from "@/lib/db";

export const PATCH = route(async (req, ctx) => {
  const id = toId(ctx.params.id);
  const b = await body<{ enabled?: boolean }>(req);
  if (typeof b.enabled !== "boolean") throw new HttpError(400, "Nothing to change.");
  const row = await one("UPDATE bonus_codes SET enabled = $1 WHERE id = $2 RETURNING id", [b.enabled, id]);
  if (!row) throw new HttpError(404, "Code not found.");
  return { ok: true };
}, { admin: true });

export const DELETE = route(async (_req, ctx) => {
  const id = toId(ctx.params.id);
  if (await one("SELECT 1 FROM bonus_redemptions WHERE code_id = $1 LIMIT 1", [id]))
    throw new HttpError(409, "This code has been used, so it can't be deleted. Switch it off instead.");
  await query("DELETE FROM bonus_codes WHERE id = $1", [id]);
  return { ok: true };
}, { admin: true });
