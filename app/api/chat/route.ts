import { route, body, HttpError } from "@/lib/api";
import { one, query } from "@/lib/db";
import { access, type ChatRole } from "@/lib/chatAccess";
import { CHAT_UNLOCK } from "@/lib/rewards";
import { levelFor } from "@/lib/levels";
import { FLY, FLY_UNLOCK } from "@/lib/chatEmoji";

const ONLINE_WINDOW = "2 minutes";

export const dynamic = "force-dynamic";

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
       SELECT m.id, CASE WHEN m.deleted THEN '' ELSE m.body END AS body, CASE WHEN m.deleted THEN m.deleted_by END AS removed, m.created_at, m.user_id, u.role, u.country, u.chat_role, u.chat_muted,
              COALESCE(NULLIF(u.name,''), split_part(u.email,'@',1)) AS name,
              CASE WHEN r.id IS NULL OR m.deleted THEN NULL ELSE json_build_object('id', r.id, 'body', left(r.body, 120), 'name', COALESCE(NULLIF(ru.name,''), split_part(ru.email,'@',1))) END AS reply,
              (SELECT COALESCE(SUM(l.delta),0)::float8 FROM points_ledger l
                WHERE l.user_id = u.id AND l.kind IN ('offer','reversal')) AS earned
       FROM chat_messages m JOIN users u ON u.id = m.user_id
       LEFT JOIN chat_messages r ON r.id = m.reply_to AND NOT r.deleted LEFT JOIN users ru ON ru.id = r.user_id
       WHERE (NOT m.deleted OR m.deleted_by IS NOT NULL) AND m.id > $1 ORDER BY m.id DESC LIMIT 60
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
  // removed messages, so open screens can replace them with a short notice (by: null = just hide it)
  const removed = sp.has("after")
    ? (await query("SELECT id, deleted_by AS by FROM chat_messages WHERE deleted AND created_at > now() - interval '1 day' ORDER BY id DESC LIMIT 100"))
    : [];
  // reactions change on old messages too, so the recent ones are always sent
  const reactions: Record<number, { emoji: string; n: number; me: boolean }[]> = {};
  for (const x of await query(
    `SELECT message_id, emoji, count(*)::int AS n, bool_or(user_id = $1) AS me FROM chat_reactions
     WHERE message_id IN (SELECT id FROM chat_messages WHERE NOT deleted ORDER BY id DESC LIMIT 100)
     GROUP BY message_id, emoji ORDER BY min(created_at)`,
    [user.id]
  )) (reactions[x.message_id] ??= []).push({ emoji: x.emoji, n: x.n, me: x.me });
  const notes = !staff ? undefined : await query(
    `SELECT g.id, g.action, g.created_at, COALESCE(NULLIF(a.name,''), 'Staff') AS actor, COALESCE(NULLIF(t.name,''), split_part(t.email,'@',1)) AS target
     FROM chat_mod_log g LEFT JOIN users a ON a.id = g.actor_id JOIN users t ON t.id = g.target_id
     WHERE g.action <> 'delete' AND g.created_at > now() - interval '2 days' ORDER BY g.id DESC LIMIT 30`
  );
  return { ...base, messages: rows, removed, reactions, ...(notes && { notes }) };
});

export const POST = route(async (req, _ctx, user) => {
  const a = await access(user);
  if (!a.unlocked) throw new HttpError(403, `Earn ${CHAT_UNLOCK} points to unlock chat.`);
  if (!a.canPost) throw new HttpError(403, a.reason || "You can't post right now.");
  const b = await body<{ body?: string; replyTo?: number }>(req);
  const text = String(b.body ?? "").replace(/\s+/g, " ").trim();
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
  const replyTo = Number.isInteger(b.replyTo) && b.replyTo! > 0 ? b.replyTo : null;
  const row = await one("INSERT INTO chat_messages (user_id, body, reply_to) VALUES ($1,$2,(SELECT id FROM chat_messages WHERE id = $3 AND NOT deleted)) RETURNING id", [user.id, text, replyTo]);
  return { id: row!.id };
});
