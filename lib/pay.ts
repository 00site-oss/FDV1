import { query } from "./db";
import { ratingFor } from "./stats";
import { rankFor, round2 } from "./rating";

/** The user's current rank and the active fixed bonuses. */
export async function payContext(userId: number) {
  const rating = await ratingFor(userId);
  const rank = rankFor(rating.overall);
  const events = await query<{ id: number; label: string; amount: string }>(
    "SELECT id, label, amount FROM bonus_events WHERE active ORDER BY id"
  );
  const bonus = round2(events.reduce((s, e) => s + Number(e.amount), 0));
  return {
    overall: rating.overall,
    rank: rank.name,
    multiplier: rank.multiplier,
    bonus,
    events: events.map((e) => ({ id: e.id, label: e.label, amount: Number(e.amount) })),
  };
}

