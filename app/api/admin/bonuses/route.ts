import { route, body, HttpError } from "@/lib/api";
import { query } from "@/lib/db";

export const dynamic = "force-dynamic";

export const GET = route(async () => ({
  bonuses: await query("SELECT id, label, amount, active, created_at FROM bonus_events ORDER BY id DESC"),
}), { admin: true });

/** e.g. { label: "Weekend boost", amount: 5 } → +5 pts on every quiz paid while active. */
export const POST = route(async (req) => {
  const b = await body<{ label?: string; amount?: number }>(req);
  const label = (b.label ?? "").trim().slice(0, 80);
  const amount = Math.round(Number(b.amount) * 100) / 100;
  if (!label) throw new HttpError(400, "Give the bonus a name.");
  if (!(amount > 0 && amount <= 1000)) throw new HttpError(400, "Bonus must be between 0.01 and 1000 points.");
  const [row] = await query("INSERT INTO bonus_events (label, amount) VALUES ($1,$2) RETURNING id", [label, amount]);
  return { id: row.id };
}, { admin: true });
