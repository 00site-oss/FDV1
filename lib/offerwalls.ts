import { RANKS } from "./rank";
import { perks, rankFor, reached } from "./rankPerks";
import crypto from "node:crypto";
import { query as defaultQuery, tx } from "./db";
import { round2 } from "./rewards";

type Q = typeof defaultQuery;

export type Offerwall = {
  id: number;
  slug: string;
  name: string;
  category: "offers" | "surveys";
  description: string;
  logo: string;
  logo_dark: boolean | null;
  is_new: boolean;
  enabled: boolean;
  paused: boolean;
  min_tier: number;
  sort: number;
  app_id: string;
  secret: string;
  iframe_url: string;
  iframe_sig_algo: string;
  iframe_sig_template: string;
  p_user: string;
  p_txn: string;
  p_amount: string;
  p_usd: string;
  p_status: string;
  p_offer: string;
  reversal_values: string;
  hash_param: string;
  hash_algo: string;
  hash_template: string;
  allowed_ips: string;
  multiplier: string | number;
  max_points_per_usd: string | number;
  ok_response: string;
  postback_query: string;
};

export const HASH_ALGOS = ["none", "md5", "sha1", "sha256", "hmac-sha1", "hmac-sha256"] as const;

/** Fills {name} placeholders from `values`; unknown names become empty. */
export function fill(template: string, values: Record<string, string>) {
  return template.replace(/\{([A-Za-z0-9_.-]+)\}/g, (_, k) => values[k] ?? "");
}

export function digest(algo: string, input: string, secret: string): string {
  switch (algo) {
    case "md5":
    case "sha1":
    case "sha256":
      return crypto.createHash(algo).update(input).digest("hex");
    case "hmac-sha1":
      return crypto.createHmac("sha1", secret).update(input).digest("hex");
    case "hmac-sha256":
      return crypto.createHmac("sha256", secret).update(input).digest("hex");
    default:
      return "";
  }
}

const safeEqual = (a: string, b: string) => {
  const x = Buffer.from(a.toLowerCase()), y = Buffer.from(b.toLowerCase());
  return x.length === y.length && crypto.timingSafeEqual(x, y);
};

/** The link that opens the wall for one user. */
export function wallUrl(w: Offerwall, user: { id: number; name: string | null; email: string }) {
  const base: Record<string, string> = { user_id: String(user.id), app_id: w.app_id, secret: w.secret };
  const sig = w.iframe_sig_algo !== "none" ? digest(w.iframe_sig_algo, fill(w.iframe_sig_template, base), w.secret) : "";
  const enc = (v: string) => encodeURIComponent(v);
  return fill(w.iframe_url, {
    user_id: enc(String(user.id)),
    app_id: enc(w.app_id),
    username: enc(user.name || `user${user.id}`),
    email: enc(user.email),
    sig,
  });
}

export type PostbackResult = { status: number; body: string; ok: boolean; note: string };

/**
 * Handles one postback from a network: checks IP and signature, then credits (or reverses)
 * points exactly once per transaction. Every request is written to postback_log.
 */
export async function handlePostback(slug: string, params: Record<string, string>, ip: string, rawQuery: string): Promise<PostbackResult> {
  const [w] = (await defaultQuery("SELECT * FROM offerwalls WHERE slug = $1", [slug])) as Offerwall[];
  const out = await processPostback(w, params, ip);
  await defaultQuery(
    "INSERT INTO postback_log (offerwall_id, slug, ip, query, ok, result) VALUES ($1,$2,$3,$4,$5,$6)",
    [w?.id ?? null, slug, ip, rawQuery.slice(0, 2000), out.ok, out.note]
  ).catch(() => {});
  return out;
}

/**
 * Admin: run a refused postback again (e.g. after fixing the secret). Uses exactly the logged
 * query and IP, so the signature and IP checks still apply and a transaction still counts once.
 */
export async function retryPostback(logId: number): Promise<PostbackResult> {
  const [row] = await defaultQuery("SELECT * FROM postback_log WHERE id = $1", [logId]);
  if (!row) return { status: 404, body: "", ok: false, note: "log entry not found" };
  if (row.ok) return { status: 409, body: "", ok: false, note: "this postback was already accepted" };
  if (row.retried_at) return { status: 409, body: "", ok: false, note: "already retried — see the newer entry in the log" };
  if (!row.query) return { status: 400, body: "", ok: false, note: "nothing was logged for this postback, so it can't be retried" };
  const params: Record<string, string> = {};
  new URLSearchParams(row.query.replace(/^\?/, "")).forEach((v, k) => (params[k] = v));
  const out = await handlePostback(row.slug, params, row.ip ?? "", row.query);
  await defaultQuery("UPDATE postback_log SET retried_at = now() WHERE id = $1", [logId]);
  return out;
}

async function processPostback(w: Offerwall | undefined, p: Record<string, string>, ip: string): Promise<PostbackResult> {
  const fail = (status: number, note: string): PostbackResult => ({ status, body: `ERROR: ${note}`, ok: false, note });
  if (!w) return fail(404, "unknown offerwall");
  if (!w.enabled) return fail(403, "offerwall is switched off");

  const ips = w.allowed_ips.split(",").map((s) => s.trim()).filter(Boolean);
  if (ips.length && !ips.includes(ip)) return fail(403, `IP ${ip} not allowed`);

  if (w.hash_algo !== "none") {
    if (!w.secret) return fail(500, "secret not set");
    const got = p[w.hash_param] ?? "";
    const want = digest(w.hash_algo, fill(w.hash_template, { ...p, secret: w.secret }), w.secret);
    if (!got || !safeEqual(got, want)) return fail(403, "signature doesn't match");
  }

  const userId = Number(p[w.p_user]);
  const txn = (p[w.p_txn] ?? "").trim();
  const raw = Number(p[w.p_amount]);
  if (!Number.isInteger(userId) || userId <= 0) return fail(400, "bad user id");
  if (!txn) return fail(400, "missing transaction id");
  if (!Number.isFinite(raw)) return fail(400, "bad amount");

  const status = w.p_status ? (p[w.p_status] ?? "").trim().toLowerCase() : "";
  const reversalValues = w.reversal_values.split(",").map((s) => s.trim().toLowerCase()).filter(Boolean);
  const isReversal = raw < 0 || (status !== "" && reversalValues.includes(status));
  const points = round2(Math.abs(raw) * Number(w.multiplier || 1));
  const usd = w.p_usd && Number.isFinite(Number(p[w.p_usd])) ? Math.abs(Number(p[w.p_usd])) : null;
  const offerName = w.p_offer ? (p[w.p_offer] ?? "").slice(0, 200) || null : null;

  // Some networks (e.g. TimeWall) sign the revenue but not the points, so check the points
  // can't be more than the signed revenue allows at your rate.
  const cap = Number(w.max_points_per_usd || 0);
  if (cap > 0) {
    if (usd === null) return fail(400, "missing revenue for the points check");
    if (points > usd * cap * 1.01 + 0.01) return fail(403, `points ${points} higher than revenue $${usd} allows`);
  }

  return tx(async (q) => {
    const [u] = await q("SELECT id FROM users WHERE id = $1 AND role = 'user' AND deleted_at IS NULL", [userId]);
    if (!u) return fail(404, `user ${userId} not found`);

    if (!isReversal) {
      const { tier } = await rankFor(userId, q); // the rank they have before this offer counts
      const p = await perks(q);
      if (points <= 0) return { status: 200, body: w.ok_response, ok: true, note: "zero amount, nothing credited" };
      const ins = await q(
        `INSERT INTO offer_conversions (offerwall_id, txn_id, kind, user_id, points, usd, offer_name, ip, in_wall)
         VALUES ($1,$2,'credit',$3,$4,$5,$6,$7,
           -- phones pause pages in the background, so a page that never said it closed counts as open for 3 hours
           EXISTS (SELECT 1 FROM offerwall_visits v WHERE v.user_id = $3 AND v.offerwall_id = $1 AND v.seen_at > now() - interval '3 hours'))
         ON CONFLICT DO NOTHING RETURNING id`,
        [w.id, txn, userId, points, usd, offerName, ip]
      );
      if (!ins.length) return { status: 200, body: "DUP", ok: true, note: `duplicate ${txn}` };
      const hours = tier ? 0 : points > p.big ? p.wait_big : p.wait; // without a rank the points arrive later
      await q("INSERT INTO points_ledger (user_id, delta, reason, kind, conversion_id, available_at) VALUES ($1,$2,$3,'offer',$4, CASE WHEN $5::int > 0 THEN now() + $5::int * interval '1 hour' END)", [
        userId, points, `${w.name}${offerName ? `: ${offerName}` : ""}`.slice(0, 200), ins[0].id, hours,
      ]);
      await reached(userId, (await rankFor(userId, q)).tier, q);
      const pct = tier ? p.bonus[tier - 1] : 0;
      const extra = round2((points * pct) / 100);
      if (extra > 0) {
        await q("UPDATE offer_conversions SET rank_bonus = $1 WHERE id = $2", [extra, ins[0].id]);
        await q("INSERT INTO points_ledger (user_id, delta, reason, kind) VALUES ($1,$2,$3,'rank')", [userId, extra, `${RANKS[tier - 1].name} ${1 + pct / 100}x points: ${w.name}`]);
      }
      return { status: 200, body: w.ok_response, ok: true, note: `credited ${points} to user ${userId}${hours ? `, arrives in ${hours} h unless they get a rank` : ""}` };
    }

    // reversal: take back what was credited for this transaction (or the sent amount if none)
    await reached(userId, (await rankFor(userId, q)).tier, q); // before the rank can drop, so their tokens stay
    const [credit] = await q(
      "SELECT id, user_id, points::float8 AS points, rank_bonus::float8 AS rank_bonus, reversed FROM offer_conversions WHERE offerwall_id = $1 AND txn_id = $2 AND kind = 'credit' FOR UPDATE",
      [w.id, txn]
    );
    const take = credit ? Number(credit.points) : points;
    const ins = await q(
      `INSERT INTO offer_conversions (offerwall_id, txn_id, kind, user_id, points, usd, offer_name, ip, reversed)
       VALUES ($1,$2,'reversal',$3,$4,$5,$6,$7,true) ON CONFLICT DO NOTHING RETURNING id`,
      [w.id, txn, userId, -take, usd, offerName, ip]
    );
    if (!ins.length) return { status: 200, body: "DUP", ok: true, note: `duplicate reversal ${txn}` };
    if (credit) {
      await q("UPDATE offer_conversions SET reversed = true WHERE id = $1", [credit.id]);
      await q("UPDATE points_ledger SET available_at = NULL WHERE conversion_id = $1", [credit.id]); // still waiting: both lines cancel out
    }
    if (take > 0)
      await q("INSERT INTO points_ledger (user_id, delta, reason, kind) VALUES ($1,$2,$3,'reversal')", [
        userId, -take, `${w.name} reversal${offerName ? `: ${offerName}` : ""}`.slice(0, 200),
      ]);
    if (credit?.rank_bonus > 0)
      await q("INSERT INTO points_ledger (user_id, delta, reason, kind) VALUES ($1,$2,$3,'rank')", [credit.user_id, -credit.rank_bonus, `Rank extra taken back: ${w.name}`]);
    return { status: 200, body: w.ok_response, ok: true, note: `reversed ${take} from user ${userId}` };
  });
}

/** Admin-editable fields with simple validation. */
export const EDITABLE = [
  "name", "category", "description", "enabled", "sort", "app_id", "secret", "iframe_url",
  "iframe_sig_algo", "iframe_sig_template", "p_user", "p_txn", "p_amount", "p_usd", "p_status", "p_offer",
  "reversal_values", "hash_param", "hash_algo", "hash_template", "allowed_ips", "multiplier", "max_points_per_usd", "ok_response", "postback_query",
  "logo", "logo_dark", "is_new", "paused", "min_tier",
] as const;

export async function listWalls(q: Q = defaultQuery) {
  return (await q("SELECT * FROM offerwalls ORDER BY sort, id")) as Offerwall[];
}
