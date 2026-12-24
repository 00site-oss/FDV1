import { SUSPENDED } from "@/lib/guard";
import { route, body, HttpError } from "@/lib/api";
import { tx } from "@/lib/db";
import { pointsToCents, wallet } from "@/lib/rewards";

/** Request a cash-out. Points are taken right away and given back if the admin rejects it. */
export const POST = route(async (req, _ctx, user) => {
  if (user.role !== "user") throw new HttpError(403, "Only users can cash out.");
  const b = await body<{ methodId?: number; points?: number; account?: string }>(req);
  const points = Number(b.points);
  const account = String(b.account ?? "").trim().slice(0, 200);
  if (!Number.isInteger(points) || points <= 0) throw new HttpError(400, "Enter a whole number of points.");

  return tx(async (q) => {
    const [u] = await q("SELECT banned FROM users WHERE id = $1 FOR UPDATE", [user.id]);
    if (u?.banned) throw new HttpError(403, SUSPENDED);
    const [m] = await q("SELECT id, name, min_points, kind, points_per_credit FROM payout_methods WHERE id = $1 AND enabled", [Number(b.methodId)]);
    if (!m) throw new HttpError(400, "Choose a cash-out option.");
    if (m.kind === "credits") {
      // swap points for FlyDollar Credits: whole credits only, the admin approves and a personal code is made
      const credits = Math.floor(points / m.points_per_credit);
      if (credits < 1) throw new HttpError(400, `1 credit costs ${m.points_per_credit.toLocaleString()} points.`);
      if (credits > 1000) throw new HttpError(400, "You can get at most 1,000 credits at a time.");
      const cost = credits * m.points_per_credit;
      if (cost < m.min_points) throw new HttpError(400, `The minimum for ${m.name} is ${m.min_points.toLocaleString()} points.`);
      const { balance } = await wallet(user.id, q);
      if (cost > balance) throw new HttpError(409, `You only have ${balance.toLocaleString()} points.`);
      const [w] = await q(
        `INSERT INTO withdrawals (user_id, method_id, method_name, points, usd_cents, account, credits)
         VALUES ($1,$2,$3,$4,0,'FlyDollar Credits',$5) RETURNING id`,
        [user.id, m.id, m.name, cost, credits]
      );
      await q("INSERT INTO points_ledger (user_id, delta, reason, kind) VALUES ($1,$2,$3,'withdrawal')", [
        user.id, -cost, `Cash out #${w.id} (${credits} FlyDollar Credit${credits === 1 ? "" : "s"})`,
      ]);
      return { id: w.id, credits, points: cost };
    }
    if (!account) throw new HttpError(400, "Fill in where we should send your payment.");
    const min = m.min_points;
    if (points < min) throw new HttpError(400, `The minimum for ${m.name} is ${min.toLocaleString()} points.`);
    const { balance } = await wallet(user.id, q);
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
