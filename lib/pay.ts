import { query } from "./db";
import { round2 } from "./payout";

/** Active fixed bonuses (added to every task payout). */
export async function payContext() {
  const events = await query<{ id: number; label: string; amount: string }>(
    "SELECT id, label, amount FROM bonus_events WHERE active ORDER BY id"
  );
  const bonus = round2(events.reduce((s, e) => s + Number(e.amount), 0));
  return {
    bonus,
    events: events.map((e) => ({ id: e.id, label: e.label, amount: Number(e.amount) })),
  };
}
