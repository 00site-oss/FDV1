import { route, body, toId, HttpError } from "@/lib/api";
import { one, query, tx } from "@/lib/db";
import { cleanCountry } from "@/lib/country";

/** Ban / mute a user, or adjust their points with a reason. */
export const PATCH = route(async (req, ctx) => {
  const id = toId(ctx.params.id);
  const b = await body<{ banned?: boolean; reset_completion?: boolean; trusted?: boolean; chat_muted?: boolean; chat_mod?: boolean; chat_can_delete?: boolean; country?: string; adjust?: number; reason?: string }>(req);
  if (!(await one("SELECT 1 FROM users WHERE id = $1 AND role = 'user' AND deleted_at IS NULL", [id]))) throw new HttpError(404, "User not found.");
  // lifting a suspension also clears the flag and stops the automatic checks, or the next login would suspend them again
  if (typeof b.banned === "boolean")
    await query("UPDATE users SET banned = $2, trusted = trusted OR (NOT $2 AND flag <> ''), flag = CASE WHEN $2 THEN flag ELSE '' END WHERE id = $1", [id, b.banned]);
  if (typeof b.trusted === "boolean") await query("UPDATE users SET trusted = $2, flag = CASE WHEN $2 AND NOT banned THEN '' ELSE flag END WHERE id = $1", [id, b.trusted]);
  // back to 100%: as many early leaves as credits that make up for them
  if (b.reset_completion === true)
    await query("UPDATE users SET early_leaves = (SELECT count(*) FROM offer_conversions WHERE user_id = $1 AND kind = 'credit' AND in_wall) WHERE id = $1", [id]);
  if (typeof b.chat_muted === "boolean") await query("UPDATE users SET chat_muted = $2 WHERE id = $1", [id, b.chat_muted]);
  if (typeof b.chat_mod === "boolean") await query("UPDATE users SET chat_role = $2 WHERE id = $1", [id, b.chat_mod ? "mod" : ""]);
  if (typeof b.chat_can_delete === "boolean") await query("UPDATE users SET chat_can_delete = $2 WHERE id = $1", [id, b.chat_can_delete]);
  if (b.country !== undefined) {
    const c = cleanCountry(b.country);
    if (b.country && !c) throw new HttpError(400, "Pick a country from the list.");
    await query("UPDATE users SET country = $2 WHERE id = $1", [id, c]);
  }
  if (b.adjust !== undefined) {
    const n = Math.round(Number(b.adjust) * 100) / 100;
    const reason = String(b.reason ?? "").trim().slice(0, 150);
    if (!Number.isFinite(n) || n === 0) throw new HttpError(400, "Enter a points amount (use − to remove).");
    if (!reason) throw new HttpError(400, "Give a reason for the adjustment.");
    await query("INSERT INTO points_ledger (user_id, delta, reason, kind) VALUES ($1,$2,$3,'admin')", [id, n, `Admin: ${reason}`]);
  }
  return { ok: true };
}, { admin: true });

/**
 * Delete a member for good. Name, email, password, messages, payment details and connections are removed. Points and
 * paid cash-outs stay as plain numbers without a name, so the books still add up.
 */
export const DELETE = route(async (req, ctx) => {
  const id = toId(ctx.params.id);
  const { email } = await body<{ email?: string }>(req);
  return tx(async (q) => {
    const [u] = await q("SELECT email FROM users WHERE id = $1 AND role = 'user' AND deleted_at IS NULL FOR UPDATE", [id]);
    if (!u) throw new HttpError(404, "User not found.");
    if (String(email ?? "").trim().toLowerCase() !== u.email) throw new HttpError(400, "Type the member's email address to confirm.");
    if ((await q("SELECT 1 FROM withdrawals WHERE user_id = $1 AND status = 'pending' LIMIT 1", [id])).length)
      throw new HttpError(409, "This member has a cash-out waiting. Pay or reject it first.");
    for (const t of ["chat_messages", "support_messages", "support_typing", "bonus_attempts", "user_networks", "offerwall_visits", "vgc_cards"]) await q(`DELETE FROM ${t} WHERE user_id = $1`, [id]);
    await q("UPDATE withdrawals SET account = '', note = NULL WHERE user_id = $1", [id]);
    await q(
      `UPDATE users SET email = 'deleted-' || id || '@deleted.invalid', name = NULL, password_hash = '', country = '', chat_role = '',
              banned = true, flag = '', flag_note = '', last_seen_at = NULL, deleted_at = now() WHERE id = $1`,
      [id]
    );
    return { ok: true };
  });
}, { admin: true });
