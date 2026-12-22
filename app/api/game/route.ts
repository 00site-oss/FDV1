import { route, body, HttpError } from "@/lib/api";
import { query, tx } from "@/lib/db";
import { GRID_TILES, PICKS, access, drawSequence, settings, type GameSymbol } from "@/lib/game";

export const dynamic = "force-dynamic";

type Pick = { tile: number; symbol: GameSymbol };

async function view(userId: number) {
  const [a, s, [play]] = await Promise.all([
    access(userId),
    settings(),
    query(
      `SELECT id, picks, status, prize_points, created_at FROM game_plays
       WHERE user_id = $1 AND (status = 'active' OR finished_at > now() - interval '10 minutes')
       ORDER BY id DESC LIMIT 1`,
      [userId]
    ),
  ]);
  return {
    ...a,
    tiles: GRID_TILES,
    picksAllowed: PICKS,
    prizes: s.prizes.filter((p) => p.points > 0 && p.weight > 0).map((p) => ({ symbol: p.symbol, points: p.points })),
    play: play ? { id: play.id, picks: play.picks as Pick[], status: play.status, prize: play.prize_points } : null,
  };
}

/** Only for users the game is open to; everyone else gets "not found", same as the page. */
export const GET = route(async (_req, _ctx, user) => {
  if (user.role !== "user") throw new HttpError(404, "Not found.");
  if (!(await access(user.id)).open) throw new HttpError(404, "Not found.");
  return view(user.id);
});

/** { action: "start" } spends 1 credit; { action: "pick", tile } flips a square. */
export const POST = route(async (req, _ctx, user) => {
  if (user.role !== "user") throw new HttpError(403, "The game is for members.");
  const b = await body<{ action?: string; tile?: number }>(req);

  await tx(async (q) => {
    const [u] = await q("SELECT banned FROM users WHERE id = $1 FOR UPDATE", [user.id]);
    const a = await access(user.id, q);
    if (u?.banned) throw new HttpError(404, "Not found.");

    if (b.action === "start") {
      if (a.active) throw new HttpError(409, "Finish your current game first.");
      if (!a.open) throw new HttpError(404, "Not found.");
      const { sequence, prize } = drawSequence(await settings(q));
      await q("INSERT INTO credit_ledger (user_id, delta, reason, kind) VALUES ($1, -1, 'Played the FlyDollar game', 'game')", [user.id]);
      await q("INSERT INTO game_plays (user_id, sequence, prize_points) VALUES ($1, $2, $3)", [user.id, JSON.stringify(sequence), prize]);
      return;
    }

    if (b.action === "pick") {
      const tile = Number(b.tile);
      if (!Number.isInteger(tile) || tile < 0 || tile >= GRID_TILES) throw new HttpError(400, "Pick a square.");
      const [p] = await q("SELECT * FROM game_plays WHERE user_id = $1 AND status = 'active' FOR UPDATE", [user.id]);
      if (!p) throw new HttpError(404, "Not found.");
      const picks = p.picks as Pick[];
      if (picks.some((x) => x.tile === tile)) throw new HttpError(409, "You already flipped that square.");
      const seq = p.sequence as GameSymbol[];
      picks.push({ tile, symbol: seq[picks.length] });
      if (picks.length < PICKS) {
        await q("UPDATE game_plays SET picks = $2 WHERE id = $1", [p.id, JSON.stringify(picks)]);
        return;
      }
      const won = picks.every((x) => x.symbol === picks[0].symbol) && p.prize_points > 0;
      await q("UPDATE game_plays SET picks = $2, status = $3, finished_at = now() WHERE id = $1", [p.id, JSON.stringify(picks), won ? "won" : "lost"]);
      if (won)
        await q("INSERT INTO points_ledger (user_id, delta, reason, kind) VALUES ($1, $2, $3, 'game')", [
          user.id, p.prize_points, `FlyDollar game win: 3× ${picks[0].symbol}`,
        ]);
      return;
    }
    throw new HttpError(400, "Unknown action.");
  });
  return view(user.id);
});
