import { SUSPENDED } from "@/lib/guard";
import { route, body, HttpError } from "@/lib/api";
import { one, query } from "@/lib/db";
import { CHAT_UNLOCK, wallet } from "@/lib/rewards";
import { levelFor } from "@/lib/levels";
import { FLY, FLY_UNLOCK } from "@/lib/chatEmoji";

const ONLINE_WINDOW = "2 minutes";

export const dynamic = "force-dynamic";

export type ChatRole = "owner" | "mod" | "user";

async function access(user: { id: number; role: string }) {
  if (user.role === "admin") return { unlocked: true, canPost: true, canFly: true, earned: 0, reason: "", myRole: "owner" as ChatRole, canDeleteOwn: true };
  const [w, u] = await Promise.all([
    wallet(user.id),
    one("SELECT banned, chat_muted, chat_role, chat_can_delete FROM users WHERE id = $1", [user.id]),
  ]);
  const myRole: ChatRole = u?.chat_role === "mod" && !u?.banned ? "mod" : "user";
  const unlocked = w.earned >= CHAT_UNLOCK || myRole === "mod";
  const reason = u?.banned ? SUSPENDED : u?.chat_muted ? "You've been muted." : "";
  return { unlocked, canPost: unlocked && !reason, canFly: w.earned >= FLY_UNLOCK, earned: w.earned, reason, myRole, canDeleteOwn: !!u?.chat_can_delete };
}

/** Public chat room. Poll with ?after=<last id> for new messages. */
export const GET = route(async (req, _ctx, user) => {
  const a = await access(user);
  // "online" = has the chat open (polls every few seconds); write at most every 30s per user
  await query("UPDATE users SET last_seen_at = now() WHERE id = $1 AND (last_seen_at IS NULL OR last_seen_at < now() - interval '30 seconds')", [user.id]);
  const on = await one(`SELECT count(*)::int AS n FROM users WHERE last_seen_at > now() - interval '${ONLINE_WINDOW}' AND NOT banned`);
  const base = { ...a, unlockAt: CHAT_UNLOCK, isAdmin: user.role === "admin", me: user.id, online: on?.n ?? 1 };
  const staff = a.myRole !== "user";
  if (!a.unlocked) return { ...base, messages: [] };
  const sp = new URL(req.url).searchParams;
  const after = Number(sp.get("after") ?? 0) || 0;
  const rows = await query(
    `SELECT * FROM (
       SELECT m.id, m.body, m.created_at, m.user_id, u.role, u.country, u.chat_role, u.chat_muted,
              COALESCE(NULLIF(u.name,''), split_part(u.email,'@',1)) AS name,
              (SELECT COALESCE(SUM(l.delta),0)::float8 FROM points_ledger l
                WHERE l.user_id = u.id AND l.kind IN ('offer','reversal')) AS earned
       FROM chat_messages m JOIN users u ON u.id = m.user_id
       WHERE NOT m.deleted AND m.id > $1 ORDER BY m.id DESC LIMIT 60
     ) x ORDER BY id`,
    [after]
  ).then((rs) =>
    rs.map(({ earned, chat_role, chat_muted, role, ...m }) => ({
      ...m,
      role,
      chatRole: (role === "admin" ? "owner" : chat_role === "mod" ? "mod" : "user") as ChatRole,
      level: levelFor(earned),
      ...(staff ? { muted: !!chat_muted } : {}), // only staff see who is muted
    }))
  );
  // ids removed since the last poll, so open screens can hide them
  const removed = sp.has("after")
    ? (await query("SELECT id FROM chat_messages WHERE deleted AND created_at > now() - interval '1 day' ORDER BY id DESC LIMIT 100")).map((r) => r.id)
    : [];
  return { ...base, messages: rows, removed };
});

export const POST = route(async (req, _ctx, user) => {
  const a = await access(user);
  if (!a.unlocked) throw new HttpError(403, `Earn ${CHAT_UNLOCK} points to unlock chat.`);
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
