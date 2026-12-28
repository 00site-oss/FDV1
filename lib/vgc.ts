import { randomInt, timingSafeEqual } from "node:crypto";
import { HttpError } from "./api";
import { query, tx } from "./db";
import { lock, unlock } from "./lock";
import { wallet } from "./rewards";

/**
 * The Virtual Game Card (VGC): every member has one, and while it's on (Admin → Game cards) cash-outs need its number, EXP date and PIN.
 * It isn't a bank card and doesn't work anywhere else. The money on it is the member's points balance.
 * The member activates it (the fee depends on their rank). It renews every Friday for a fee. Without enough points the fee is taken
 * once more, the balance goes below zero and the card stops, without further fees, until the balance is back at zero or higher.
 */
type Q = typeof query;
export type VgcSettings = { enabled: boolean; activation: number[]; renewal: number };
type Row = { user_id: number; number: string; pin_enc: string; state: "inactive" | "active" | "stopped"; blocked: boolean; exp: string | null; due: boolean; locked: boolean; fails: number; banned: boolean };

const ZONE = "America/Los_Angeles"; // Fridays follow the site's own time zone, like Sunday points
const TRIES = 5, LOCK_MINUTES = 15;

export async function vgcSettings(q: Q = query): Promise<VgcSettings> {
  return (await q("SELECT enabled, activation, renewal FROM vgc_settings WHERE id = 1"))[0] as VgcSettings;
}

/** SQL: the first Friday that is at least 5 days away, so nobody pays a renewal right after activating. */
const FRIDAY = `(SELECT (d + (12 - extract(isodow FROM d)::int) % 7)::timestamp AT TIME ZONE '${ZONE}' FROM (SELECT (now() AT TIME ZONE '${ZONE}')::date + 5 AS d) x)`;

const digits = (n: number) => Array.from({ length: n }, () => randomInt(10)).join("");
/** 16 digits that can't be mistaken for a bank card: those never start with 0, and the check digit is wrong on purpose. */
function newNumber(): string {
  for (;;) {
    const n = `0012${digits(12)}`;
    const sum = [...n].reverse().reduce((s, c, i) => { const d = Number(c) * (i % 2 ? 2 : 1); return s + (d > 9 ? d - 9 : d); }, 0);
    if (sum % 10) return n;
  }
}

const read = async (userId: number, q: Q) =>
  (await q(
    `SELECT c.*, to_char(c.valid_until AT TIME ZONE '${ZONE}', 'YYYY-MM-DD') AS exp, c.valid_until <= now() AS due, COALESCE(c.locked_until > now(), false) AS locked, u.banned
     FROM vgc_cards c JOIN users u ON u.id = c.user_id WHERE c.user_id = $1`, [userId]))[0] as Row | undefined;

/** The member's card, made when they don't have one yet. */
async function ensure(userId: number, q: Q): Promise<Row> {
  for (let i = 0; i < 5; i++) {
    const c = await read(userId, q);
    if (c) return c;
    await q("INSERT INTO vgc_cards (user_id, number, pin_enc) VALUES ($1,$2,$3) ON CONFLICT DO NOTHING", [userId, newNumber(), lock(digits(4))]);
  }
  throw new Error("No game card could be made");
}

const lockUser = (q: Q, userId: number) => q("SELECT 1 FROM users WHERE id = $1 FOR UPDATE", [userId]);
const fee = (q: Q, userId: number, points: number, reason: string) =>
  points > 0 ? q("INSERT INTO points_ledger (user_id, delta, reason, kind) VALUES ($1,$2,$3,'card')", [userId, -points, reason]) : null;
const needsWork = (c: Row, balance: number) => (c.state === "active" && c.due) || (c.state === "stopped" && balance >= 0);

/** Takes the renewals that are due, or starts a stopped card again once the balance allows it. The user row must be locked. */
async function settle(userId: number, q: Q, s: VgcSettings): Promise<Row> {
  let c = await ensure(userId, q);
  let { balance } = await wallet(userId, q);
  while (needsWork(c, balance)) {
    if (c.state === "stopped") await q(`UPDATE vgc_cards SET state = 'active', valid_until = ${FRIDAY} WHERE user_id = $1`, [userId]);
    else if (c.banned || c.blocked) await q(`UPDATE vgc_cards SET valid_until = ${FRIDAY} WHERE user_id = $1`, [userId]); // can't use it, so no fee
    else {
      await fee(q, userId, s.renewal, "Game card renewal");
      const paid = s.renewal === 0 || balance >= s.renewal;
      balance -= s.renewal;
      await q(paid
        ? `UPDATE vgc_cards SET valid_until = ((valid_until AT TIME ZONE '${ZONE}') + interval '7 days') AT TIME ZONE '${ZONE}' WHERE user_id = $1`
        : "UPDATE vgc_cards SET state = 'stopped' WHERE user_id = $1", [userId]);
      if (!paid) return (await read(userId, q))!;
    }
    c = (await read(userId, q))!;
  }
  return c;
}

/** The card as it is right now. */
async function current(userId: number, s: VgcSettings): Promise<Row> {
  const c = await ensure(userId, query);
  if (c.state === "inactive" || (c.state === "active" && !c.due) || !s.enabled) return c;
  return tx(async (q) => { await lockUser(q, userId); return settle(userId, q, s); });
}

/** What activating costs. Turning a card on again is never cheaper than a renewal, or cancelling on Thursday would dodge Friday's fee. */
const price = (s: VgcSettings, tier: number, before: boolean) => Math.max(s.activation[tier] ?? s.activation[0], before ? s.renewal : 0);

export type CardInfo = { state: "inactive" | "active" | "stopped" | "blocked"; last4: string; exp: string | null; fee: number; renewal: number };
/** For the member's pages. null = cards are switched off. */
export async function cardInfo(userId: number, tier: number): Promise<CardInfo | null> {
  const s = await vgcSettings();
  if (!s.enabled) return null;
  const c = await current(userId, s);
  return { state: c.blocked ? "blocked" : c.state, last4: c.number.slice(-4), exp: c.state === "inactive" ? null : c.exp, fee: price(s, tier, !!c.exp), renewal: s.renewal };
}

/** Number, EXP and PIN, only for its owner and only once it's activated. */
export async function cardDetails(userId: number) {
  const s = await vgcSettings();
  const c = await current(userId, s);
  if (!s.enabled || c.blocked || c.state === "inactive") throw new HttpError(409, "Activate your card first.");
  let pin = unlock(c.pin_enc);
  if (!pin) { pin = digits(4); await query("UPDATE vgc_cards SET pin_enc = $2 WHERE user_id = $1", [userId, lock(pin)]); }
  return { number: c.number, exp: c.exp, pin };
}

/** `shown` is the fee the member agreed to; if their rank or the price changed meanwhile, they are asked again. */
export async function activate(userId: number, tierOf: (q: Q) => Promise<number>, shown: unknown) {
  await ensure(userId, query);
  await tx(async (q) => {
    await lockUser(q, userId);
    const s = await vgcSettings(q);
    if (!s.enabled) throw new HttpError(409, "Game cards are switched off right now.");
    const c = await settle(userId, q, s);
    if (c.blocked) throw new HttpError(403, "Your card is blocked. Write to Support.");
    if (c.state !== "inactive") throw new HttpError(409, "Your card is already activated.");
    const cost = price(s, await tierOf(q), !!c.exp);
    if (shown !== cost) throw new HttpError(409, `Activating now costs ${cost.toLocaleString("en-US")} points. Please check and try again.`);
    const { balance } = await wallet(userId, q);
    if (balance < cost) throw new HttpError(409, `Activating costs ${cost.toLocaleString("en-US")} points and you have ${Math.floor(balance).toLocaleString("en-US")}.`);
    await fee(q, userId, cost, "Game card activation");
    await q(`UPDATE vgc_cards SET state = 'active', valid_until = ${FRIDAY}, fails = 0, locked_until = NULL WHERE user_id = $1`, [userId]);
  });
}

/** The member doesn't want the card any more: no more renewals. Using it again means activating it again. */
export async function cancel(userId: number) {
  await tx(async (q) => {
    await lockUser(q, userId);
    await settle(userId, q, await vgcSettings(q)); // a renewal that was due is still taken
    await q("UPDATE vgc_cards SET state = 'inactive' WHERE user_id = $1", [userId]);
  });
}

/** Checks the card typed in for a cash-out. Returns why it's declined, or null. The user row must be locked. */
export async function checkCard(q: Q, userId: number, typed: { number?: unknown; exp?: unknown; pin?: unknown } | undefined): Promise<string | null> {
  const s = await vgcSettings(q);
  if (!s.enabled) return null;
  const c = await settle(userId, q, s);
  if (c.blocked) return "Your card is blocked. Write to Support.";
  if (c.state === "inactive") return "Your card isn't activated yet.";
  if (c.state === "stopped") return "Your card balance is below zero. Earn it back to use your card again.";
  if (c.locked) return `Too many wrong tries. Wait ${LOCK_MINUTES} minutes and try again.`;
  const only = (v: unknown) => String(v ?? "").replace(/\D/g, "").slice(0, 20);
  const [y, m, d] = c.exp!.split("-");
  const right = `${c.number}|${m}${d}${y.slice(2)}|${unlock(c.pin_enc)}`;
  const given = `${only(typed?.number)}|${only(typed?.exp)}|${only(typed?.pin)}`;
  if (right.length === given.length && timingSafeEqual(Buffer.from(right), Buffer.from(given))) {
    if (c.fails) await q("UPDATE vgc_cards SET fails = 0 WHERE user_id = $1", [userId]);
    return null;
  }
  await q(`UPDATE vgc_cards SET fails = CASE WHEN fails + 1 >= ${TRIES} THEN 0 ELSE fails + 1 END,
     locked_until = CASE WHEN fails + 1 >= ${TRIES} THEN now() + interval '${LOCK_MINUTES} minutes' ELSE locked_until END WHERE user_id = $1`, [userId]);
  return c.fails + 1 >= TRIES ? `Too many wrong tries. Wait ${LOCK_MINUTES} minutes and try again.` : "The card number, EXP date or PIN is wrong.";
}

let swept = 0;
/** Friday renewals of members who aren't here. Runs along with other requests, at most every 5 minutes. */
export async function renewDue(now = false) {
  if (!now && Date.now() - swept < 300_000) return;
  swept = Date.now();
  const s = await vgcSettings();
  if (!s.enabled) return;
  const due = await query("SELECT c.user_id FROM vgc_cards c JOIN users u ON u.id = c.user_id WHERE c.state = 'active' AND c.valid_until <= now() AND u.deleted_at IS NULL LIMIT 200");
  for (const { user_id } of due) await tx(async (q) => { await lockUser(q, user_id); await settle(user_id, q, s); });
}

/** Admin: fees and the on/off switch. */
export async function saveVgc(b: Partial<VgcSettings>) {
  const whole = (n: unknown) => typeof n === "number" && Number.isInteger(n) && n >= 0 && n <= 100_000;
  if (typeof b.enabled !== "boolean" || !Array.isArray(b.activation) || b.activation.length !== 4 || !b.activation.every(whole) || !whole(b.renewal))
    throw new HttpError(400, "Fees must be whole numbers from 0 to 100,000.");
  await tx(async (q) => {
    const [old] = await q("SELECT enabled FROM vgc_settings WHERE id = 1 FOR UPDATE");
    // switched on again: Fridays that passed while it was off are not charged
    if (b.enabled && !old.enabled) await q(`UPDATE vgc_cards SET valid_until = ${FRIDAY} WHERE state = 'active' AND valid_until <= now()`);
    await q("UPDATE vgc_settings SET enabled = $1, activation = $2, renewal = $3 WHERE id = 1", [b.enabled, b.activation, b.renewal]);
  });
}

/** Admin: block, unblock, a new number and PIN, or activation without a fee. */
export async function cardAction(userId: number, action: unknown) {
  await ensure(userId, query);
  await tx(async (q) => {
    await lockUser(q, userId);
    if (action === "block" || action === "unblock") {
      await settle(userId, q, await vgcSettings(q));
      await q("UPDATE vgc_cards SET blocked = $2 WHERE user_id = $1", [userId, action === "block"]);
    } else if (action === "new") await q("UPDATE vgc_cards SET number = $2, pin_enc = $3, fails = 0, locked_until = NULL WHERE user_id = $1", [userId, newNumber(), lock(digits(4))]);
    else if (action === "activate") await q(`UPDATE vgc_cards SET state = 'active', valid_until = ${FRIDAY} WHERE user_id = $1 AND state = 'inactive'`, [userId]);
    else throw new HttpError(400, "Unknown action.");
  });
}
