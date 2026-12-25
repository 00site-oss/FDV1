import { route, body, toId, HttpError } from "@/lib/api";
import { query } from "@/lib/db";
import { payLtc } from "@/lib/cryptopay";

export const maxDuration = 45;

/** The admin sends a waiting LTC cash-out with one press. `again`: they checked that an unclear one did not go out. */
export const POST = route(async (req, ctx) => {
  const id = toId(ctx.params.id);
  const { again } = await body<{ again?: boolean }>(req);
  if (again) await query("UPDATE withdrawals SET auto_state = '' WHERE id = $1 AND status = 'pending' AND (auto_state = 'check' OR (auto_state = 'sending' AND auto_at < now() - interval '3 minutes'))", [id]);
  const r = await payLtc(id, true);
  if (!r.sent) throw new HttpError(409, r.unclear ? `${r.reason} Look in your Plisio account before you do anything else.` : `Nothing was sent. ${r.reason}`);
  return r.sent;
}, { admin: true });
