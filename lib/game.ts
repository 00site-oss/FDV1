import { SUSPENDED } from "./guard";
import { randomInt } from "crypto";
import { query } from "@/lib/db";

/**
 * FlyDollar Credits game: a 3×9 grid of 27 hidden squares. Each play costs 1 credit.
 * The player flips 3 squares; 3 matching prize symbols win that symbol's points, anything else loses.
 * The result is decided on the server when the play starts (like a scratch card), so it can't be cheated
 * from the browser. The user can keep playing until their credits are used up; then it's hidden until they get more
 * (a FlyDollar Credits cash-out or a credits code).
 */

type Q = typeof query;

export const GRID_TILES = 27; // 3 rows × 9 columns
export const PICKS = 3;
export const SYMBOLS = ["fly", "gem", "gold", "cash", "star", "clover"] as const;
export type GameSymbol = (typeof SYMBOLS)[number];
export const PRIZE_SYMBOLS: GameSymbol[] = ["fly", "gem", "gold", "cash"];

export type Prize = { symbol: GameSymbol; points: number; weight: number };
export type GameSettings = { win_pct: number; prizes: Prize[] };

export async function settings(q: Q = query): Promise<GameSettings> {
  const [r] = await q("SELECT win_pct, prizes FROM game_settings WHERE id = 1");
  return { win_pct: r?.win_pct ?? 20, prizes: (r?.prizes ?? []) as Prize[] };
}

export function cleanSettings(b: { win_pct?: unknown; prizes?: unknown }): GameSettings {
  const win = Math.trunc(Number(b.win_pct));
  if (!(win >= 0 && win <= 100)) throw new Error("Win chance must be 0–100%.");
  if (!Array.isArray(b.prizes)) throw new Error("Prizes are missing.");
  const prizes: Prize[] = PRIZE_SYMBOLS.map((symbol) => {
    const p = (b.prizes as Prize[]).find((x) => x?.symbol === symbol) ?? { points: 0, weight: 0 };
    const points = Math.trunc(Number(p.points));
    const weight = Math.trunc(Number(p.weight));
    if (!(points >= 0 && points <= 10_000_000)) throw new Error("Prize points must be 0 or more.");
    if (!(weight >= 0 && weight <= 1000)) throw new Error("Prize weights must be 0–1000.");
    return { symbol, points, weight };
  });
  return { win_pct: win, prizes };
}

/** The 3 symbols this play will reveal, decided now. */
export function drawSequence(s: GameSettings): { sequence: GameSymbol[]; prize: number } {
  const winners = s.prizes.filter((p) => p.points > 0 && p.weight > 0);
  if (winners.length && randomInt(100) < s.win_pct) {
    let r = randomInt(winners.reduce((t, p) => t + p.weight, 0));
    const p = winners.find((x) => (r -= x.weight) < 0)!;
    return { sequence: [p.symbol, p.symbol, p.symbol], prize: p.points };
  }
  for (;;) {
    const seq = Array.from({ length: PICKS }, () => SYMBOLS[randomInt(SYMBOLS.length)]);
    if (!(seq[0] === seq[1] && seq[1] === seq[2])) return { sequence: seq, prize: 0 };
  }
}

export async function credits(userId: number, q: Q = query): Promise<number> {
  const [r] = await q("SELECT COALESCE(SUM(delta),0)::int AS c FROM credit_ledger WHERE user_id = $1", [userId]);
  return r?.c ?? 0;
}

/** Can this user see / play the game right now, and why not. */
export async function access(userId: number, q: Q = query) {
  const [r] = await q(
    `SELECT
       (SELECT COALESCE(SUM(delta),0)::int FROM credit_ledger WHERE user_id = $1) AS credits,
       EXISTS (SELECT 1 FROM credit_ledger WHERE user_id = $1 AND kind = 'code') AS redeemed,
       (SELECT id FROM game_plays WHERE user_id = $1 AND status = 'active' LIMIT 1) AS active_id,
       (SELECT max(finished_at) FROM game_plays WHERE user_id = $1 AND status <> 'active') AS last_game,
       (SELECT max(created_at) FROM withdrawals WHERE user_id = $1 AND status <> 'rejected') AS last_cashout,
       (SELECT banned FROM users WHERE id = $1) AS banned`,
    [userId]
  );
  const credits = r?.credits ?? 0;
  const active = !!r?.active_id;
  let reason = "";
  if (r?.banned) reason = SUSPENDED;
  else if (!active) {
    if (!r?.redeemed) reason = "Get FlyDollar Credits on the Cash Out page (swap your points), then redeem your code to unlock the game.";
    else if (credits < 1) reason = "You've used all your FlyDollar Credits. Get more on the Cash Out page to play again.";
  }
  return { credits, open: !r?.banned && (active || !reason), active, reason };
}
