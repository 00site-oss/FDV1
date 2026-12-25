import { createCipheriv, createDecipheriv, createHash, randomBytes } from "node:crypto";
import { ProxyAgent, fetch as request } from "undici";
import { one, query, tx } from "./db";
import { isLtcAddress } from "./ltc";

/**
 * NOT IN USE: Plisio went offline in November 2026, so the admin section is taken out until another sender replaces it.
 * Automatic LTC cash-outs through the owner's Plisio account (Admin → Crypto payouts).
 * Money can't be called back, so: every request is claimed in the database before anything is sent, it is sent at most
 * once, and when the answer is unclear it is left for the admin ("check") instead of being tried again.
 * withdrawals.auto_state: '' not tried | sending | sent | check
 */

export type CryptoSettings = {
  enabled: boolean; method_id: number | null; key_enc: string; proxy_enc: string;
  max_cents: number; day_cents: number; first_waits: boolean;
};
export const cryptoSettings = async () => (await one<CryptoSettings>("SELECT * FROM crypto_settings WHERE id = 1"))!;

// The key can spend money, so it isn't kept readable in the database.
const secret = () => createHash("sha256").update(`crypto-payouts:${process.env.SESSION_SECRET ?? ""}`).digest();
export function lock(text: string): string {
  if (!text) return "";
  const iv = randomBytes(12), c = createCipheriv("aes-256-gcm", secret(), iv);
  const body = Buffer.concat([c.update(text, "utf8"), c.final()]);
  return Buffer.concat([iv, c.getAuthTag(), body]).toString("base64");
}
function unlock(text: string): string {
  if (!text) return "";
  try {
    const b = Buffer.from(text, "base64"), d = createDecipheriv("aes-256-gcm", secret(), b.subarray(0, 12));
    d.setAuthTag(b.subarray(12, 28));
    return Buffer.concat([d.update(b.subarray(28)), d.final()]).toString("utf8");
  } catch {
    return ""; // SESSION_SECRET was changed: the key has to be entered again
  }
}

/** `sure`: Plisio (or we) refused, so nothing was sent. Not sure: it may or may not have gone out. */
class PayError extends Error { constructor(message: string, public sure: boolean) { super(message); } }

async function plisio(s: CryptoSettings, path: string, params: Record<string, string> = {}, ms = 6000): Promise<any> {
  const key = unlock(s.key_enc), proxy = unlock(s.proxy_enc);
  if (!key) throw new PayError("Add the Plisio key first.", true);
  let status = 0, d: any;
  const agent = proxy ? new ProxyAgent(proxy) : undefined;
  try {
    const url = `${process.env.PLISIO_URL || "https://api.plisio.net/api/v1"}${path}?${new URLSearchParams({ ...params, api_key: key })}`;
    const res = await request(url, { signal: AbortSignal.timeout(ms), redirect: "error", dispatcher: agent });
    status = res.status;
    d = await res.json();
  } catch {
    throw new PayError(status ? `Plisio gave an unreadable answer (${status}).` : "Plisio didn't answer.", false);
  } finally {
    agent?.close().catch(() => {});
  }
  if (d?.status === "success" && d.data) return d.data;
  let why = String(d?.data?.message ?? d?.message ?? `error ${status}`);
  try { why = Object.values(JSON.parse(why)).flat().join(" "); } catch { /* plain text */ }
  throw new PayError(`Plisio: ${why.split(key).join("…").slice(0, 200)}`, status >= 400 && status < 500 && d?.status === "error");
}

/** LTC in the Plisio account. */
export async function ltcBalance(s: CryptoSettings): Promise<number> {
  const n = Number((await plisio(s, "/balances/LTC")).balance);
  if (!Number.isFinite(n)) throw new PayError("Plisio didn't say how much LTC there is.", true);
  return n;
}

async function ltcPrice(s: CryptoSettings): Promise<number> {
  const list = await plisio(s, "/currencies/USD");
  const c = Array.isArray(list) ? list.find((x: any) => x?.cid === "LTC") : null;
  const price = Number(c?.price_usd);
  if (!c || c.maintenance === true || !(price >= 10 && price <= 2000)) throw new PayError("No usable LTC price from Plisio right now.", true);
  return price;
}

const wait = (id: number, note: string) => query("UPDATE withdrawals SET auto_state = '', auto_note = $2 WHERE id = $1 AND status = 'pending'", [id, note.slice(0, 250)]);

/** Why a request has to wait for the admin, or '' when it can go out by itself. */
async function reasonToWait(q: typeof query, s: CryptoSettings, w: any): Promise<string> {
  if (!s.enabled) return "Automatic payouts are off";
  if (w.banned || w.flag) return "This member is flagged";
  if (w.usd_cents > s.max_cents) return "Above the limit per payout";
  const [r] = await q(
    `SELECT (SELECT COALESCE(sum(usd_cents),0)::int FROM withdrawals WHERE auto_state <> '' AND auto_at > now() - interval '24 hours') AS day,
            EXISTS (SELECT 1 FROM withdrawals WHERE user_id = $1 AND status = 'paid' AND credits = 0 AND id <> $2
                    AND NOT EXISTS (SELECT 1 FROM gift_codes g WHERE g.withdrawal_id = withdrawals.id)) AS paid_before,
            (SELECT user_id FROM withdrawals WHERE lower(account) = lower($3) ORDER BY id LIMIT 1) <> $1 AS shared`,
    [w.user_id, w.id, w.account]
  );
  if (r.shared) return "Another member used this address first";
  if (s.first_waits && !r.paid_before) return "First cash-out of this member";
  if (r.day + w.usd_cents > s.day_cents) return "The limit for 24 hours is reached";
  return "";
}

export type Sent = { ltc: string; txUrl: string };

/**
 * Pay a pending request in LTC. By itself (`byAdmin` false) only when all limits allow it; the admin's button skips the
 * limits. Returns what was sent, or why nothing was.
 */
export async function payLtc(id: number, byAdmin = false): Promise<{ sent?: Sent; reason?: string; unclear?: boolean }> {
  // 1. claim it: the settings row is locked, so two requests can't pass the daily limit together
  const claim = await tx(async (q) => {
    const [s] = (await q("SELECT * FROM crypto_settings WHERE id = 1 FOR UPDATE")) as CryptoSettings[];
    const [w] = await q(
      `SELECT w.id, w.user_id, w.method_id, w.usd_cents, w.account, w.status, w.auto_state, u.banned, u.flag
       FROM withdrawals w JOIN users u ON u.id = w.user_id WHERE w.id = $1 FOR UPDATE OF w`, [id]);
    if (!w || !s.method_id || w.method_id !== s.method_id) return { reason: "This isn't an LTC cash-out." };
    if (w.status !== "pending" || w.auto_state) return { reason: "This request was already handled." };
    let reason = isLtcAddress(w.account) ? "" : "Not a valid LTC address";
    if (!reason && !byAdmin) reason = await reasonToWait(q as typeof query, s, w);
    if (reason) {
      await q("UPDATE withdrawals SET auto_note = $2 WHERE id = $1", [id, reason]);
      return { reason };
    }
    await q("UPDATE withdrawals SET auto_state = 'sending', auto_at = now(), auto_note = '' WHERE id = $1", [id]);
    return { s, w };
  });
  if (!claim.s) return { reason: claim.reason };
  const { s, w } = claim;

  // 2. price and balance: nothing has been sent yet, so any problem just puts it back
  let ltc: string;
  try {
    const [price, balance] = await Promise.all([ltcPrice(s), ltcBalance(s)]);
    const amount = Math.floor((w.usd_cents / 100 / price) * 1e8) / 1e8;
    if (!(amount > 0)) throw new PayError("The amount is too small.", true);
    if (balance < amount) throw new PayError("Not enough LTC in your Plisio account", true);
    ltc = amount.toFixed(8);
  } catch (e) {
    const reason = e instanceof PayError ? e.message : "Something went wrong before sending";
    await wait(id, reason);
    return { reason };
  }

  // 3. send, once
  let op: any;
  try {
    op = await plisio(s, "/operations/withdraw", { currency: "LTC", type: "cash_out", to: w.account, amount: ltc, feePlan: "normal" }, 20000);
    if (!op.id || ["error", "cancelled", "expired"].includes(op.status)) throw new PayError(`Plisio reported "${op.status ?? "no id"}".`, false);
  } catch (e) {
    const reason = e instanceof PayError ? e.message : "The answer was lost.";
    if (e instanceof PayError && e.sure) {
      await wait(id, reason);
      return { reason };
    }
    await query("UPDATE withdrawals SET auto_state = 'check', auto_note = $2 WHERE id = $1", [id, `${reason} ${ltc} LTC may have been sent`.slice(0, 250)]);
    return { reason, unclear: true };
  }
  const link = [op.tx_url].flat()[0];
  const txUrl = typeof link === "string" && /^https:\/\/[^\s"'<>]+$/.test(link) ? link.slice(0, 300) : "";
  await query(
    `UPDATE withdrawals SET auto_state = 'sent', auto_note = '', status = 'paid', handled_at = now(), note = $2, payout_id = $3, tx_url = $4 WHERE id = $1`,
    [id, `${ltc} LTC sent`, String(op.id).slice(0, 100), txUrl]
  );
  return { sent: { ltc, txUrl } };
}
