import { route, body, toId, HttpError } from "@/lib/api";
import { one, query } from "@/lib/db";
import { cardAction, renewDue, saveVgc, vgcSettings, type VgcSettings } from "@/lib/vgc";

export const dynamic = "force-dynamic";

/** Card fees and every member's card. The full number and the PIN are never sent to the admin. */
export const GET = route(async () => {
  await renewDue(true);
  return {
    settings: await vgcSettings(),
    fees: (await one("SELECT COALESCE(-sum(delta),0)::float8 AS n FROM points_ledger WHERE kind = 'card'"))!.n,
    cards: await query(
      `SELECT u.id, u.email, u.name, u.banned, right(c.number, 4) AS last4, COALESCE(c.state, 'inactive') AS state, COALESCE(c.blocked, false) AS blocked, c.valid_until,
              COALESCE((SELECT sum(delta) FROM points_ledger l WHERE l.user_id = u.id),0)::float8 AS balance
       FROM users u LEFT JOIN vgc_cards c ON c.user_id = u.id WHERE u.role = 'user' AND u.deleted_at IS NULL
       ORDER BY (COALESCE(c.state, 'inactive') = 'inactive'), u.id DESC LIMIT 500`),
  };
}, { admin: true });

export const PUT = route(async (req) => saveVgc(await body<Partial<VgcSettings>>(req)), { admin: true });

export const POST = route(async (req) => {
  const b = await body<{ userId?: string; action?: string }>(req);
  const id = toId(String(b.userId));
  if (!(await one("SELECT 1 FROM users WHERE id = $1 AND role = 'user' AND deleted_at IS NULL", [id]))) throw new HttpError(404, "User not found.");
  await cardAction(id, b.action);
}, { admin: true });
