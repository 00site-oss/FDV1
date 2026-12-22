import { route, body, HttpError } from "@/lib/api";
import { tx } from "@/lib/db";
import { MIN_CASHOUT, pointsToCents, wallet } from "@/lib/rewards";

/** Request a cash-out. Points are taken right away and given back if the admin rejects it. */
export const POST = route(async (req, _ctx, user) => {
  if (user.role !== "user") throw new HttpError(403, "Only users can cash out.");
  const b = await body<{ methodId?: number; points?: number; account?: string }>(req);
  const points = Number(b.points);
  const account = String(b.account ?? "").trim().slice(0, 200);
  if (!Number.isInteger(points) || points <= 0) throw new HttpError(400, "Enter a whole number of points.");
  if (!account) throw new HttpError(400, "Fill in where we should send your payment.");

  return tx(async (q) => {
    const [u] = await q("SELECT banned FROM users WHERE id = $1 FOR UPDATE", [user.id]);
    if (u?.banned) throw new HttpError(403, "Your account is banned.");
    const [m] = await q("SELECT id, name, min_points FROM payout_methods WHERE id = $1 AND enabled", [Number(b.methodId)]);
    if (!m) throw new HttpError(400, "Choose a cash-out option.");
    const min = Math.max(MIN_CASHOUT, m.min_points);
    if (points < min) throw new HttpError(400, `The minimum for ${m.name} is ${min.toLocaleString()} points.`);
    const { balance } = await wallet(user.id, q);
    if (balance < MIN_CASHOUT) throw new HttpError(409, `You need at least ${MIN_CASHOUT.toLocaleString()} points to cash out.`);
    if (points > balance) throw new HttpError(409, `You only have ${balance.toLocaleString()} points.`);
    const [w] = await q(
      `INSERT INTO withdrawals (user_id, method_id, method_name, points, usd_cents, account)
       VALUES ($1,$2,$3,$4,$5,$6) RETURNING id`,
      [user.id, m.id, m.name, points, pointsToCents(points), account]
    );
    await q("INSERT INTO points_ledger (user_id, delta, reason, kind) VALUES ($1,$2,$3,'withdrawal')", [
      user.id, -points, `Cash out #${w.id} (${m.name})`,
    ]);
    return { id: w.id };
  });
});
