import { route, body, toId, HttpError } from "@/lib/api";
import { query } from "@/lib/db";
import { checkLogo } from "@/lib/payoutLogoCheck";

export const PATCH = route(async (req, ctx) => {
  const b = await body<{ name?: string; description?: string; field_label?: string; min_points?: number; enabled?: boolean; logo?: string; points_per_credit?: number }>(req);
  const sets: string[] = [], vals: unknown[] = [];
  const add = (k: string, v: unknown) => { vals.push(v); sets.push(`${k} = $${vals.length}`); };
  if (b.name !== undefined) { const v = String(b.name).trim().slice(0, 60); if (!v) throw new HttpError(400, "Name can't be empty."); add("name", v); }
  if (b.description !== undefined) add("description", String(b.description).trim().slice(0, 200));
  if (b.field_label !== undefined) add("field_label", String(b.field_label).trim().slice(0, 60) || "Account");
  if (b.min_points !== undefined) {
    const m = Math.trunc(Number(b.min_points));
    if (!(m >= 1 && m <= 100_000_000)) throw new HttpError(400, "The minimum must be a whole number of points, 1 or more.");
    add("min_points", m);
  }
  if (b.points_per_credit !== undefined) {
    const r = Math.trunc(Number(b.points_per_credit));
    if (!(r >= 1 && r <= 10_000_000)) throw new HttpError(400, "Points per credit must be 1 or more.");
    add("points_per_credit", r);
  }
  if (b.enabled !== undefined) add("enabled", !!b.enabled);
  if (b.logo !== undefined) add("logo", checkLogo(b.logo));
  if (!sets.length) throw new HttpError(400, "Nothing to change.");
  vals.push(toId(ctx.params.id));
  await query(`UPDATE payout_methods SET ${sets.join(", ")} WHERE id = $${vals.length}`, vals);
  return { ok: true };
}, { admin: true });

/** Remove an option. Past requests keep its name. */
export const DELETE = route(async (_req, ctx) => {
  await query("DELETE FROM payout_methods WHERE id = $1", [toId(ctx.params.id)]);
  return { ok: true };
}, { admin: true });
