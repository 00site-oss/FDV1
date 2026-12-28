import { route, body, HttpError } from "@/lib/api";
import { one, query } from "@/lib/db";
import { cryptoSettings, ltcBalance } from "@/lib/cryptopay";
import { lock } from "@/lib/lock";

export const dynamic = "force-dynamic";

/** Settings of the automatic LTC cash-outs. The key and the relay link are never sent back. ?balance=1 also asks Plisio. */
export const GET = route(async (req) => {
  const s = await cryptoSettings();
  const ask = new URL(req.url).searchParams.has("balance") && !!s.key_enc;
  let balance: number | null = null, problem = "";
  if (ask) await ltcBalance(s).then((n) => { balance = n; }, (e) => { problem = e.message; });
  const [options, day] = await Promise.all([
    query("SELECT id, name FROM payout_methods WHERE kind = 'payout' ORDER BY sort, id"),
    one("SELECT COALESCE(sum(usd_cents),0)::int AS cents, count(*) FILTER (WHERE auto_state = 'check')::int AS unclear FROM withdrawals WHERE auto_state <> '' AND auto_at > now() - interval '24 hours'"),
  ]);
  const { key_enc, proxy_enc, enabled, method_id, max_cents, day_cents, first_waits } = s;
  return { settings: { enabled, method_id, max_cents, day_cents, first_waits }, hasKey: !!key_enc, hasProxy: !!proxy_enc, balance, problem, options, day: day!.cents };
}, { admin: true });

export const PUT = route(async (req) => {
  const b = await body<{ enabled?: boolean; method_id?: number | null; max_cents?: number; day_cents?: number; first_waits?: boolean; key?: string; proxy?: string }>(req);
  const s = await cryptoSettings();
  const cents = (v: unknown, what: string, max: number) => {
    const n = Number(v);
    if (!Number.isInteger(n) || n < 1 || n > max) throw new HttpError(400, `${what} must be from $0.01 to $${(max / 100).toLocaleString("en-US")}.`);
    return n;
  };
  const next = {
    ...s,
    enabled: b.enabled ?? s.enabled,
    method_id: b.method_id === undefined ? s.method_id : b.method_id,
    max_cents: b.max_cents === undefined ? s.max_cents : cents(b.max_cents, "The limit per payout", 50_000),
    day_cents: b.day_cents === undefined ? s.day_cents : cents(b.day_cents, "The limit for 24 hours", 500_000),
    first_waits: b.first_waits ?? s.first_waits,
  };
  if (b.key !== undefined) next.key_enc = lock(String(b.key).trim().slice(0, 300));
  if (b.proxy !== undefined) {
    const p = String(b.proxy).trim().slice(0, 500);
    let ok = !p;
    try { ok = ok || ["http:", "https:"].includes(new URL(p).protocol); } catch { /* not a link */ }
    if (!ok) throw new HttpError(400, "The relay link must start with http:// or https://");
    next.proxy_enc = lock(p);
  }
  if (next.method_id !== null && !(await one("SELECT 1 FROM payout_methods WHERE id = $1 AND kind = 'payout'", [next.method_id]))) throw new HttpError(400, "Choose your LTC option from the list.");
  if (b.enabled) throw new HttpError(400, "Plisio is offline, so automatic payouts can't be switched on.");
  if (next.enabled && (!next.method_id || !next.key_enc)) {
    if (b.enabled) throw new HttpError(400, "Add the Plisio key and choose your LTC option first.");
    next.enabled = false; // the key or the option was taken out
  }
  if (next.enabled && !s.enabled) {
    try { await ltcBalance(next); } catch (e) { throw new HttpError(400, `Not switched on: the connection to Plisio doesn't work. ${(e as Error).message}`); }
  }
  await query("UPDATE crypto_settings SET enabled=$1, method_id=$2, key_enc=$3, proxy_enc=$4, max_cents=$5, day_cents=$6, first_waits=$7 WHERE id = 1",
    [next.enabled, next.method_id, next.key_enc, next.proxy_enc, next.max_cents, next.day_cents, next.first_waits]);
  return { ok: true };
}, { admin: true });
