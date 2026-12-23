"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { api } from "@/lib/client";
import Flag from "@/components/Flag";
import { useAuth } from "@/components/providers/AuthProvider";

export type ChatMsg = {
  id: number; body: string; created_at: string; user_id: number; role: string; name: string; country: string; level: number;
  chatRole: Role; muted?: boolean;
};
type Role = "owner" | "mod" | "user";
type ChatRes = {
  unlocked: boolean; canPost: boolean; earned: number; reason: string; unlockAt: number; isAdmin: boolean;
  me: number; online: number; myRole: Role; canDeleteOwn: boolean; messages: ChatMsg[]; removed?: number[];
};
type ChatState = Omit<ChatRes, "messages" | "removed">;

const EMOJI = ["😀", "😂", "🥲", "😍", "😎", "🤔", "😅", "😭", "😡", "🥳", "👍", "👎", "👏", "🙏", "💪", "🔥", "💯", "🎉", "💰", "💸", "🪙", "🤑", "✅", "❌", "⏳", "👀", "❤️", "💙", "🚀", "⭐"];

/**
 * The FlyDollar chat room. `dock` = slim panel on the right of every page (computers);
 * `page` = the Chat tab (phones and computers).
 */
export default function ChatPanel({ variant = "page", onClose }: { variant?: "page" | "dock"; onClose?: () => void }) {
  const { user } = useAuth();
  const meName = user ? user.name || user.email.split("@")[0] : undefined;
  const [state, setState] = useState<ChatState | null>(null);
  const [msgs, setMsgs] = useState<ChatMsg[]>([]);
  const [text, setText] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const [emoji, setEmoji] = useState(false);
  const [menu, setMenu] = useState(false);
  const [unseen, setUnseen] = useState(0);
  const last = useRef(0);
  const box = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const stick = useRef(true);

  const poll = useCallback(async () => {
    if (typeof document !== "undefined" && document.hidden && last.current) return;
    try {
      const { messages, removed, ...s } = await api<ChatRes>(`/api/chat?after=${last.current}`);
      setState(s);
      if (messages.length || removed?.length) {
        setMsgs((old) => {
          const gone = new Set(removed ?? []);
          const fresh = messages.filter((m) => !old.some((o) => o.id === m.id));
          return [...old.filter((m) => !gone.has(m.id)), ...fresh].slice(-200);
        });
        if (messages.length) {
          if (last.current && !stick.current) setUnseen((n) => n + messages.length);
          last.current = messages[messages.length - 1].id;
        }
      }
    } catch {
      /* try again on the next tick */
    }
  }, []);

  useEffect(() => {
    poll();
    const t = setInterval(poll, 3000);
    const vis = () => !document.hidden && poll();
    document.addEventListener("visibilitychange", vis);
    return () => { clearInterval(t); document.removeEventListener("visibilitychange", vis); };
  }, [poll]);

  useEffect(() => {
    const el = box.current;
    if (el && stick.current) el.scrollTop = el.scrollHeight;
  }, [msgs]);

  const toBottom = () => {
    const el = box.current;
    if (el) el.scrollTo({ top: el.scrollHeight, behavior: "smooth" });
    stick.current = true;
    setUnseen(0);
  };

  const send = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!text.trim() || busy) return;
    setBusy(true);
    setErr("");
    try {
      await api("/api/chat", { body: { body: text } });
      setText("");
      setEmoji(false);
      stick.current = true;
      await poll();
    } catch (e2) {
      setErr((e2 as Error).message);
    } finally {
      setBusy(false);
      input.current?.focus();
    }
  };

  const remove = async (id: number) => {
    if (!confirm("Delete this message for everyone?")) return;
    await api(`/api/chat/${id}`, { method: "DELETE" }).catch(() => {});
    setMsgs((m) => m.filter((x) => x.id !== id));
  };

  const [who, setWho] = useState<{ m: ChatMsg; x: number; y: number } | null>(null);
  const moderate = async (userId: number, action: "mute" | "unmute" | "mod" | "unmod") => {
    setWho(null);
    setErr("");
    try {
      await api("/api/chat/moderate", { body: { userId, action } });
      setMsgs((list) =>
        list.map((x) =>
          x.user_id !== userId ? x
          : action === "mute" || action === "unmute" ? { ...x, muted: action === "mute" }
          : { ...x, chatRole: action === "mod" ? "mod" : "user" }
        )
      );
    } catch (e) {
      setErr((e as Error).message);
    }
  };

  const mention = (name: string) => {
    setText((t) => (t.endsWith(" ") || !t ? t : t + " ") + `@${name} `);
    input.current?.focus();
  };

  const frame =
    variant === "dock"
      ? "h-full border-l"
      : "h-[calc(100dvh-230px)] min-h-[440px] border sm:h-[70vh]";

  return (
    <div className={`relative flex flex-col overflow-hidden border-line bg-deep ${frame}`}>
      {/* title bar */}
      <div className="relative flex items-center gap-3 border-b border-line bg-surface px-4 py-3">
        <p className="min-w-0 flex-1 truncate text-[20px] font-extrabold tracking-[-0.02em]">
          {variant === "dock" ? "Chat" : "Members"}
        </p>
        <span className="flex items-center gap-2 text-[15px] font-medium text-gray-700">
          <span className="h-2 w-2 rounded-full bg-emerald-400" />
          {state ? `${state.online.toLocaleString()} online` : "…"}
        </span>
        <div className="relative">
          <button type="button" onClick={() => setMenu((v) => !v)} aria-expanded={menu} className="px-2 py-1 text-[15px] font-medium text-brand-400 hover:underline">
            Rules
          </button>
          {menu && (
            <div className="absolute right-0 top-10 z-20 w-64 border border-line bg-surface p-4 text-[15px]" onMouseLeave={() => setMenu(false)}>
              <p className="font-bold text-ink">Chat rules</p>
              <ol className="mt-2 list-decimal space-y-1 pl-5 text-gray-700">
                <li>Be nice to each other.</li>
                <li>No spam, referral links or begging.</li>
                <li>Never share passwords or personal info.</li>
                <li>Staff will never ask for your password.</li>
              </ol>
              {onClose && (
                <button type="button" onClick={onClose} className="fd-btn-line mt-4 w-full py-1.5 text-[15px]">
                  Hide chat
                </button>
              )}
            </div>
          )}
        </div>
      </div>

      {!state ? (
        <div className="flex-1 p-4 text-[16px] text-gray-500">Loading chat…</div>
      ) : !state.unlocked ? (
        <Locked earned={state.earned} unlockAt={state.unlockAt} compact={variant === "dock"} />
      ) : (
        <>
          {/* messages */}
          <div
            ref={box}
            onScroll={(e) => {
              const el = e.currentTarget;
              stick.current = el.scrollHeight - el.scrollTop - el.clientHeight < 60;
              if (stick.current) setUnseen(0);
            }}
            className="fd-scroll relative flex-1 overflow-y-auto py-2"
           
          >
            {msgs.length === 0 && <p className="p-4 text-[16px] text-gray-500">No messages yet. Say hello!</p>}
            {who && (
              <UserMenu
                m={who.m}
                x={who.x}
                y={who.y}
                me={state.me}
                myRole={state.myRole}
                onClose={() => setWho(null)}
                onReply={() => { mention(who.m.name); setWho(null); }}
                onAction={(a) => moderate(who.m.user_id, a)}
              />
            )}
            {msgs.map((m) => (
              <Row
                key={m.id}
                m={m}
                mine={m.user_id === state.me}
                canDelete={state.myRole === "owner" || (m.user_id === state.me && state.canDeleteOwn)}
                staff={state.myRole !== "user"}
                onDelete={() => remove(m.id)}
                onName={(e) => {
                  const r = (e.currentTarget as HTMLElement).getBoundingClientRect();
                  const host = box.current?.getBoundingClientRect();
                  setWho({ m, x: r.left - (host?.left ?? 0), y: r.bottom - (host?.top ?? 0) + (box.current?.scrollTop ?? 0) });
                }}
                meName={meName}
              />
            ))}
          </div>

          {unseen > 0 && (
            <button type="button" onClick={toBottom} className="fd-btn absolute bottom-[104px] left-1/2 -translate-x-1/2 px-4 py-1.5 text-[15px]">
              {unseen} new
            </button>
          )}

          {/* message box */}
          <div className="border-t border-line bg-surface p-3">
            {err && <p className="mb-1.5 text-[15px] font-medium text-red-300">{err}</p>}
            {!state.canPost ? (
              <p className="px-1 py-2 text-[15px] text-gray-700">{state.reason || "You can't post right now."}</p>
            ) : (
              <form onSubmit={send} className="relative flex items-stretch gap-1.5">
                <input
                  ref={input}
                  value={text}
                  onChange={(e) => setText(e.target.value)}
                  maxLength={300}
                  aria-label="Message"
                  placeholder="Write a message"
                  className="min-w-0 flex-1 border-2 border-field bg-deep px-3 py-2 text-[16px] text-ink outline-none focus:border-mint"
                />
                <button type="button" onClick={() => setEmoji((v) => !v)} aria-label="Emoji" className="px-1.5 text-[24px] leading-none text-gray-700 hover:text-mint">
                  ☺
                </button>
                <button disabled={busy || !text.trim()} className="fd-btn px-4 text-[16px] disabled:opacity-50">
                  Send
                </button>
                {emoji && (
                  <div className="absolute bottom-[52px] right-0 z-20 grid w-[280px] grid-cols-6 border border-line bg-surface p-2">
                    {EMOJI.map((e) => (
                      <button key={e} type="button" onClick={() => { setText((t) => t + e); input.current?.focus(); }} className="p-1.5 text-[22px] leading-none hover:bg-gray-100">
                        {e}
                      </button>
                    ))}
                  </div>
                )}
              </form>
            )}
            <p className="mt-2 flex justify-between text-[14px] text-gray-500">
              <span>Click a name for options</span>
              <span>{300 - text.length} left</span>
            </p>
          </div>
        </>
      )}
    </div>
  );
}

function Row({
  m, mine, canDelete, staff, onDelete, onName, meName,
}: { m: ChatMsg; mine: boolean; canDelete: boolean; staff: boolean; onDelete: () => void; onName: (e: React.MouseEvent) => void; meName?: string }) {
  const time = new Date(m.created_at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", hour12: false });
  const pingsMe = !!meName && !mine && m.body.toLowerCase().includes(`@${meName.toLowerCase()}`);
  const admin = m.chatRole === "owner";
  return (
    <div
      className={`group relative px-4 py-1.5 text-[16px] leading-[1.45] ${pingsMe ? "bg-pine" : ""} hover:bg-gray-100`}
    >
      <span className="mr-1.5 text-[13px] text-gray-400" title={new Date(m.created_at).toLocaleString()}>{time}</span>
      <Flag code={m.country} className="mr-1 h-[11px] w-4 align-[-1px]" />
      <button type="button" onClick={onName} title="Options" className={`font-bold hover:underline ${admin ? "text-brand-500" : mine ? "text-mint" : nameColor(m.user_id)}`}>
        {m.name}
      </button>
      {admin ? (
        <span className="ml-1.5 bg-brand-600 px-1.5 text-[13px] font-semibold text-white">Owner</span>
      ) : m.chatRole === "mod" ? (
        <span className="ml-1.5 bg-mint-note px-1.5 text-[13px] font-semibold text-mint-ink">Mod</span>
      ) : (
        <span className="ml-1.5 text-[13px] text-gray-500" title={`Level ${m.level}`}>Lv {m.level}</span>
      )}
      {staff && m.muted && <span className="ml-1 text-[13px] text-gray-500">(muted)</span>}
      <span className="text-gray-400">: </span>
      <span className="break-words text-gray-800">{highlight(m.body)}</span>
      {canDelete && (
        <button type="button" onClick={onDelete} className="ml-2 text-[14px] text-brand-500 opacity-0 hover:underline focus:opacity-100 group-hover:opacity-100">
          Delete
        </button>
      )}
    </div>
  );
}

const NAME_COLORS = ["text-[#8CC8FF]", "text-[#8FE0B8]", "text-[#D9B0FF]", "text-[#FFBE85]", "text-[#7FDCE0]", "text-[#FFADC8]", "text-[#DDD98A]"];
const nameColor = (id: number) => NAME_COLORS[id % NAME_COLORS.length];

/** Makes @mentions stand out. */
function highlight(body: string) {
  return body.split(/(@[\p{L}\p{N}_.\-]{2,40})/gu).map((part, i) =>
    part.startsWith("@") ? <span key={i} className="font-semibold text-brand-300">{part}</span> : <React.Fragment key={i}>{part}</React.Fragment>
  );
}

function Locked({ earned, unlockAt, compact }: { earned: number; unlockAt: number; compact: boolean }) {
  const have = Math.max(0, Math.floor(earned));
  const pct = Math.min(1, have / unlockAt);
  const left = Math.max(0, unlockAt - have);
  const R = 46;
  const C = 2 * Math.PI * R;
  return (
    <div className="flex flex-1 flex-col items-center justify-center px-6 py-8 text-center">
      <div className={`relative ${compact ? "h-24 w-24" : "h-32 w-32"}`}>
        <svg viewBox="0 0 108 108" className="h-full w-full -rotate-90">
          <circle cx="54" cy="54" r={R} fill="none" stroke="#3A101A" strokeWidth="8" />
          <circle cx="54" cy="54" r={R} fill="none" stroke="#FF5468" strokeWidth="8" strokeDasharray={C} strokeDashoffset={C * (1 - pct)} />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <svg viewBox="0 0 24 24" className="h-7 w-7 text-mint" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            <rect x="4.5" y="10.5" width="15" height="10" rx="2.5" /><path d="M8 10.5V7.5a4 4 0 0 1 8 0v3" />
          </svg>
          <span className="mt-0.5 text-[14px] font-bold">{Math.round(pct * 100)}%</span>
        </div>
      </div>
      <p className="mt-5 text-[26px] font-extrabold leading-tight tracking-[-0.03em]">Chat unlocks at {unlockAt.toLocaleString()} points</p>
      <p className="mt-2 max-w-[36ch] text-[17px] text-gray-700">
        <b className="text-brand-300">{left.toLocaleString()} pts</b> to go. Points from surveys and offers count.
      </p>
      <Link href="/home" className="fd-btn mt-6 px-7 py-3 text-[17px]">
        Start earning
      </Link>
    </div>
  );
}

/** Pops up under a name: Reply for everyone; Mute/Unmute for MODs and the owner; Make/Remove MOD for the owner. */
function UserMenu({
  m, x, y, me, myRole, onClose, onReply, onAction,
}: {
  m: ChatMsg; x: number; y: number; me: number; myRole: Role;
  onClose: () => void; onReply: () => void; onAction: (a: "mute" | "unmute" | "mod" | "unmod") => void;
}) {
  const self = m.user_id === me;
  const canMute = !self && myRole !== "user" && m.chatRole !== "owner" && (myRole === "owner" || m.chatRole !== "mod");
  const canMod = !self && myRole === "owner" && m.chatRole !== "owner";
  const item = "block w-full px-4 py-2 text-left hover:bg-gray-100";
  return (
    <>
      <div className="fixed inset-0 z-20" onClick={onClose} />
      <div
        className="absolute z-30 w-44 border border-line bg-surface py-1 text-[16px]"
        style={{ left: Math.max(4, Math.min(x, 150)), top: y + 2 }}
      >
        <p className="truncate border-b border-line px-4 py-1.5 text-[14px] text-gray-500">{m.name}</p>
        <button type="button" className={item} onClick={onReply}>Reply</button>
        {canMute && (m.muted ? (
          <button type="button" className={item} onClick={() => onAction("unmute")}>Unmute</button>
        ) : (
          <button type="button" className={item} onClick={() => onAction("mute")}>Mute</button>
        ))}
        {canMod && (m.chatRole === "mod" ? (
          <button type="button" className={item} onClick={() => onAction("unmod")}>Remove MOD</button>
        ) : (
          <button type="button" className={`${item} text-mint`} onClick={() => onAction("mod")}>Make MOD</button>
        ))}
      </div>
    </>
  );
}
