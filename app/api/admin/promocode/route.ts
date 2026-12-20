import { route, body, HttpError } from "@/lib/api";
import { tx } from "@/lib/db";
import { SAVINGS_LOCK, savings } from "@/lib/economy";
import { money } from "@/lib/score";

/** Create the one-time promocode. Allowed only once; amount × uses is taken from savings. */
export const POST = route(async (req) => {
  const b = await body<{ code?: string; amountCents?: number; maxUses?: number }>(req);
  const code = String(b.code ?? "").trim();
  const amount = Number(b.amountCents);
  const uses = Number(b.maxUses);
  if (!/^[A-Za-z0-9_-]{3,32}$/.test(code)) throw new HttpError(400, "Code: 3–32 letters, numbers, - or _.");
  if (!Number.isInteger(amount) || amount < 1) throw new HttpError(400, "Amount per use must be at least 1 cent.");
  if (!Number.isInteger(uses) || uses < 1 || uses > 100000) throw new HttpError(400, "Number of uses must be 1–100000.");
  return tx(async (q) => {
    await q("SELECT pg_advisory_xact_lock($1)", [SAVINGS_LOCK]);
    const [exists] = await q("SELECT 1 FROM promocode");
    if (exists) throw new HttpError(409, "The one-time promocode has already been created.");
    const sv = await savings(q);
    const cost = amount * uses;
    if (cost > sv.balanceCents)
      throw new HttpError(409, `That costs ${money(cost)} but Admin Savings is ${money(sv.balanceCents)}.`);
    await q("INSERT INTO promocode (id, code, amount_cents, max_uses) VALUES (1,$1,$2,$3)", [code, amount, uses]);
    return { ok: true, cost: money(cost) };
  });
}, { admin: true });
