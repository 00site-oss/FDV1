import { SUSPENDED } from "@/lib/guard";
import { route, body, HttpError } from "@/lib/api";
import { one, query } from "@/lib/db";
import { CHAT_TIER, RANKS, rankOf, type RankCounts } from "@/lib/rank";
import { rankCounts, rankFor } from "@/lib/rankPerks";
import { wallet } from "@/lib/rewards";
import { FLY, FLY_UNLOCK } from "@/lib/chatEmoji";

const ONLINE_WINDOW = "2 minutes";

export const dynamic = "force-dynamic";

export type ChatRole = "owner" | "mod" | "user";

async function access(user: { id: number; role: string }) {
  if (user.role === "admin") return { unlocked: true, canPost: true, canFly: true, earned: 0, score: 0, reason: "", myRole: "owner" as ChatRole, canDeleteOwn: true };
  const [w, u, rank] = await Promise.all([
    wallet(user.id),
    one("SELECT banned, chat_muted, chat_role, chat_can_delete FROM users WHERE id = $1", [user.id]),
    rankFor(user.id),
  ]);
  const myRole: ChatRole = u?.chat_role === "mod" && !u?.banned ? "mod" : "user";
  const unlocked = rank.tier >= CHAT_TIER || myRole === "mod";
  const reason = u?.banned ? SUSPENDED : u?.chat_muted ? "You've been muted." : "";
  return { unlocked, canPost: unlocked && !reason, canFly: w.earned >= FLY_UNLOCK, earned: w.earned, score: rank.score, reason, myRole, canDeleteOwn: !!u?.chat_can_delete };
}

/** Public chat room. Poll with ?after=<last id> for new messages. */
export const GET = route(async (req, _ctx, user) => {
  const a = await access(user);
  // "online" = has the chat open (polls every few seconds); write at most every 30s per user
  await query("UPDATE users SET last_seen_at = now() WHERE id = $1 AND (last_seen_at IS NULL OR last_seen_at < now() - interval '30 seconds')", [user.id]);
  const on = await one(`SELECT count(*)::int AS n FROM users WHERE last_seen_at > now() - interval '${ONLINE_WINDOW}' AND NOT banned`);
  const base = { ...a, isAdmin: user.role === "admin", me: user.id, online: on?.n ?? 1 };
  const staff = a.myRole !== "user";
  if (!a.unlocked) return { ...base, messages: [] };
  const sp = new URL(req.url).searchParams;
  const after = Number(sp.get("after") ?? 0) || 0;
  const rows = await query(
    `SELECT * FROM (
       SELECT m.id, m.body, m.created_at, m.user_id, u.role, u.country, u.chat_role, u.chat_muted,
              COALESCE(NULLIF(u.name,''), split_part(u.email,'@',1)) AS name
       FROM chat_messages m JOIN users u ON u.id = m.user_id
       WHERE NOT m.deleted AND m.id > $1 ORDER BY m.id DESC LIMIT 60
     ) x ORDER BY id`,
    [after]
  );
  const authors = rows.length ? await query(`SELECT u.id, ${rankCounts("u.id")} AS counts FROM users u WHERE u.id = ANY($1::int[])`, [Array.from(new Set(rows.map((m) => m.user_id)))]) : [];
  const tiers = new Map(authors.map((x) => [x.id, rankOf(x.counts as RankCounts).tier]));
  const messages = rows.map(({ chat_role, chat_muted, role, ...m }) => ({
    ...m,
    role,
    chatRole: (role === "admin" ? "owner" : chat_role === "mod" ? "mod" : "user") as ChatRole,
    tier: tiers.get(m.user_id) ?? 0,
    ...(staff ? { muted: !!chat_muted } : {}), // only staff see who is muted
  }));
  // ids removed since the last poll, so open screens can hide them
  const removed = sp.has("after")
    ? (await query("SELECT id FROM chat_messages WHERE deleted AND created_at > now() - interval '1 day' ORDER BY id DESC LIMIT 100")).map((r) => r.id)
    : [];
  return { ...base, messages, removed };
});

export const POST = route(async (req, _ctx, user) => {
  const a = await access(user);
  if (!a.unlocked) throw new HttpError(403, `Chat is for ${RANKS[CHAT_TIER - 1].name} rank and higher.`);
  if (!a.canPost) throw new HttpError(403, a.reason || "You can't post right now.");
  const text = String((await body<{ body?: string }>(req)).body ?? "").replace(/\s+/g, " ").trim();
  if (!text) throw new HttpError(400, "Write a message first.");
  if (text.length > 300) throw new HttpError(400, "Messages can be up to 300 characters.");
  if (text.includes(FLY) && !a.canFly)
    throw new HttpError(403, `The FlyDollar emoji unlocks at ${FLY_UNLOCK.toLocaleString("en-US")} points from surveys and offers.`);
  if (user.role !== "admin") {
    const recent = await one(
      "SELECT 1 FROM chat_messages WHERE user_id = $1 AND created_at > now() - interval '3 seconds'",
      [user.id]
    );
    if (recent) throw new HttpError(429, "Slow down a little.");
  }
  const row = await one("INSERT INTO chat_messages (user_id, body) VALUES ($1,$2) RETURNING id", [user.id, text]);
  return { id: row!.id };
});
