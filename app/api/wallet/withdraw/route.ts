import { SUSPENDED } from "@/lib/guard";
import { route, body, HttpError } from "@/lib/api";
import { tx } from "@/lib/db";
import { countryOf } from "@/lib/country";
import { takeCode, worksIn } from "@/lib/giftcards";
import { money } from "@/lib/money";
import { payLtc } from "@/lib/cryptopay";
import { isLtcAddress } from "@/lib/ltc";
import { pointsToCents, wallet } from "@/lib/rewards";
import { checkCard } from "@/lib/vgc";

export const maxDuration = 45;

/**
 * Request a cash-out. Points are taken right away and given back if the admin rejects it.
 * Gift cards are instant: the answer holds the claim code, or `declined` with the reason (nothing is taken then).
 * While game cards are on, the card's number, EXP and PIN must be right; otherwise the answer is `declined` too.
 * LTC can go out by itself (lib/cryptopay.ts); the answer then holds `sent`.
 */
export const POST = route(async (req, _ctx, user) => {
  if (user.role !== "user") throw new HttpError(403, "Only users can cash out.");
  const b = await body<{ methodId?: number; points?: number; account?: string; amount?: number; card?: { number?: string; exp?: string; pin?: string } }>(req);
  const points = Number(b.points);
  const account = String(b.account ?? "").trim().slice(0, 200);
  if (!Number.isInteger(points) || points <= 0) throw new HttpError(400, "Enter a whole number of points.");

  const done = await tx(async (q): Promise<Record<string, unknown>> => {
    const [u] = await q("SELECT banned FROM users WHERE id = $1 FOR UPDATE", [user.id]);
    if (u?.banned) throw new HttpError(403, SUSPENDED);
    const [m] = await q(`SELECT m.id, m.name, m.min_points, m.kind, m.points_per_credit, ${worksIn("$2")} AS here FROM payout_methods m WHERE m.id = $1 AND m.enabled`, [Number(b.methodId), countryOf(user, req)]);
    if (!m) throw new HttpError(400, "Choose a cash-out option.");
    if (!m.here) throw new HttpError(403, `${m.name} is not available in your country.`);
    const refused = await checkCard(q, user.id, b.card);
    if (refused) return { declined: refused };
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
    if (m.kind === "giftcard") {
      const gift = await takeCode(q, m.id, Math.trunc(Number(b.amount)) || 0);
      if (!gift) return { declined: "This amount just sold out. Choose another amount or try again later." };
      if (gift.points !== points) return { declined: `The price has changed to ${gift.points.toLocaleString()} points. Please try again.` };
      const { balance } = await wallet(user.id, q);
      if (gift.points > balance) return { declined: `This card costs ${gift.points.toLocaleString()} points and you have ${Math.floor(balance).toLocaleString()}.`, short: true };
      const face = money(Number(b.amount), gift.currency);
      const [w] = await q(
        `INSERT INTO withdrawals (user_id, method_id, method_name, points, usd_cents, account, status, handled_at)
         VALUES ($1,$2,$3,$4,$5,'Instant gift card','paid',now()) RETURNING id`,
        [user.id, m.id, m.name, points, pointsToCents(points)]
      );
      await q("UPDATE gift_codes SET redeemed_at = now(), withdrawal_id = $2 WHERE id = $1", [gift.id, w.id]);
      await q("INSERT INTO points_ledger (user_id, delta, reason, kind) VALUES ($1,$2,$3,'withdrawal')", [user.id, -points, `Gift card #${w.id} (${m.name}, ${face})`]);
      return { id: w.id, code: gift.code, face };
    }
    if (!account) throw new HttpError(400, "Fill in where we should send your payment.");
    const [auto] = await q("SELECT 1 FROM crypto_settings WHERE method_id = $1", [m.id]);
    if (auto && !isLtcAddress(account)) throw new HttpError(400, "That isn't a valid Litecoin address. It starts with ltc1, L or M.");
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
    return { id: w.id, auto: !!auto };
  });
  if (!done.auto) return done;
  // the request is safely stored; whatever happens now, it is either sent once or waits for the admin
  const pay = await payLtc(done.id as number).catch((e) => { console.error("LTC payout", done.id, (e as Error).message); return {} as Awaited<ReturnType<typeof payLtc>>; });
  return { id: done.id, sent: pay.sent };
});
