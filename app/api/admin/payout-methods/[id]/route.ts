import { route, body, toId, HttpError } from "@/lib/api";
import { one, query } from "@/lib/db";
import { checkCountries, checkCurrency, freeCodes } from "@/lib/giftcards";
import { checkLogo } from "@/lib/payoutLogoCheck";

export const PATCH = route(async (req, ctx) => {
  const id = toId(ctx.params.id);
  const b = await body<{ name?: string; description?: string; field_label?: string; min_points?: number; enabled?: boolean; logo?: string; points_per_credit?: number; kind?: string; currency?: string; countries?: string[] }>(req);
  const sets: string[] = [], vals: unknown[] = [];
  const add = (k: string, v: unknown) => { vals.push(v); sets.push(`${k} = $${vals.length}`); };
  const m = await one("SELECT kind, currency FROM payout_methods WHERE id = $1", [id]);
  if (!m) throw new HttpError(404, "Option not found.");
  const kind = b.kind ?? m.kind, currency = b.currency === undefined ? m.currency : checkCurrency(b.currency);
  if (kind !== m.kind && (![kind, m.kind].every((k) => k === "payout" || k === "giftcard"))) throw new HttpError(400, "This option can't change to that type.");
  if ((kind !== m.kind || currency !== m.currency) && (await freeCodes(id))) throw new HttpError(409, "Remove the unused claim codes first. They belong to the current type and currency.");
  if (kind !== m.kind) add("kind", kind);
  if (currency !== m.currency) add("currency", currency);
  if (b.countries !== undefined) add("countries", checkCountries(b.countries));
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
    if (!(r >= 1 && r <= (kind === "giftcard" ? 100_000 : 10_000_000))) throw new HttpError(400, kind === "giftcard" ? "The price in points must be from 1 to 100,000." : "Points per credit must be 1 or more.");
    add("points_per_credit", r);
  }
  if (b.enabled !== undefined) add("enabled", !!b.enabled);
  if (b.logo !== undefined) add("logo", checkLogo(b.logo));
  if (!sets.length) throw new HttpError(400, "Nothing to change.");
  vals.push(id);
  await query(`UPDATE payout_methods SET ${sets.join(", ")} WHERE id = $${vals.length}`, vals);
  return { ok: true };
}, { admin: true });

/** Remove an option. Past requests keep its name. */
export const DELETE = route(async (_req, ctx) => {
  const id = toId(ctx.params.id), left = await freeCodes(id);
  if (left) throw new HttpError(409, `This gift card still has ${left} unused code${left === 1 ? "" : "s"}. Remove them first, or just switch it off.`);
  await query("DELETE FROM payout_methods WHERE id = $1", [id]);
  return { ok: true };
}, { admin: true });
