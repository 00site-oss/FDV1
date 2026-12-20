import { route, body, HttpError } from "@/lib/api";
import { query, tx } from "@/lib/db";
import { SAVINGS_LOCK, savings } from "@/lib/economy";
import { money } from "@/lib/score";

export const dynamic = "force-dynamic";

export const GET = route(async () => ({
  giveaways: await query(
    `SELECT g.id, g.title, g.target_score::float8 AS target_score, g.reward_cents, g.max_winners,
            g.starts_at, g.ends_at, (g.ends_at > now()) AS live,
            (SELECT count(*)::int FROM giveaway_claims c WHERE c.giveaway_id = g.id) AS winners
     FROM giveaways g ORDER BY g.id DESC`
  ),
}), { admin: true });

/** Time-limited challenge, e.g. "Reach Overall Score 30 within 7 days → $0.02". Reserved from savings. */
export const POST = route(async (req) => {
  const b = await body<{ title?: string; targetScore?: number; rewardCents?: number; maxWinners?: number; days?: number }>(req);
  const title = String(b.title ?? "").trim().slice(0, 120);
  const target = Math.round(Number(b.targetScore) * 100) / 100;
  const reward = Number(b.rewardCents);
  const winners = Number(b.maxWinners);
  const days = Number(b.days);
  if (!title) throw new HttpError(400, "Give the giveaway a title.");
  if (!(target > 0 && target <= 100000)) throw new HttpError(400, "Target score must be above 0.");
  if (!Number.isInteger(reward) || reward < 1) throw new HttpError(400, "Reward must be at least 1 cent.");
  if (!Number.isInteger(winners) || winners < 1 || winners > 10000) throw new HttpError(400, "Winners must be 1–10000.");
  if (!(days > 0 && days <= 365)) throw new HttpError(400, "Duration must be 1–365 days.");
  return tx(async (q) => {
    await q("SELECT pg_advisory_xact_lock($1)", [SAVINGS_LOCK]);
    const sv = await savings(q);
    const cost = reward * winners;
    if (cost > sv.balanceCents)
      throw new HttpError(409, `That reserves ${money(cost)} but Admin Savings is ${money(sv.balanceCents)}.`);
    const [row] = await q(
      `INSERT INTO giveaways (title, target_score, reward_cents, max_winners, ends_at)
       VALUES ($1,$2,$3,$4, now() + ($5 || ' days')::interval) RETURNING id`,
      [title, target, reward, winners, String(days)]
    );
    return { id: row.id, reserved: money(cost) };
  });
}, { admin: true });
