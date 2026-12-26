"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { api } from "@/lib/client";
import Flag from "@/components/Flag";
import { useAuth } from "@/components/providers/AuthProvider";
import { FLY, FLY_UNLOCK } from "@/lib/chatEmoji";

export type ChatMsg = {
  id: number; body: string; created_at: string; user_id: number; role: string; name: string; country: string; level: number;
  chatRole: Role; muted?: boolean;
};
type Role = "owner" | "mod" | "user";
type ChatRes = {
  unlocked: boolean; canPost: boolean; canFly: boolean; earned: number; reason: string; unlockAt: number; isAdmin: boolean;
  me: number; online: number; myRole: Role; canDeleteOwn: boolean; messages: ChatMsg[]; removed?: number[];
};
type ChatState = Omit<ChatRes, "messages" | "removed">;

const EMOJI = ["😀", "😂", "🥲", "😍", "😎", "🤔", "😅", "😭", "😡", "🥳", "👍", "👎", "👏", "🙏", "💪", "🔥", "💯", "🎉", "💰", "💸", "🪙", "🤑", "✅", "❌", "⏳", "👀", "❤️", "💙", "🚀", "⭐"];

/** The FlyDollar emoji, sized like the emoji characters around it. */
const FlyEmoji = ({ className = "" }: { className?: string }) => (
  // eslint-disable-next-line @next/next/no-img-element
  <img src="/emoji-fly.svg" alt="FlyDollar emoji" title="FlyDollar" draggable={false} className={`inline-block h-[1.25em] w-[1.25em] object-contain align-[-0.25em] ${className}`} />
);

/** The members' chat room. Shown inside SidePanel, which gives it its height. */
export default function ChatPanel() {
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

  return (
    <div className="relative flex min-h-0 flex-1 flex-col">
      {/* title bar */}
      <div className="relative flex items-center gap-2 border-b border-line px-3.5 py-2">
        <h2 className="flex-1 text-[15px]">Chat</h2>
        <span className="flex items-center gap-2 text-[13px] font-medium text-gray-700">
          <span className="h-2 w-2 rounded-full bg-emerald-400" />
          {state ? `${state.online.toLocaleString()} online` : "…"}
        </span>
        <div className="relative">
          <button type="button" onClick={() => setMenu((v) => !v)} aria-expanded={menu} className="py-1 pl-1 text-[13px] font-medium text-brand-400 hover:underline">
            Rules
          </button>
          {menu && (
            <div className="absolute right-0 top-10 z-20 w-64 rounded-[14px] border border-line bg-pop p-4 text-[13px]" onMouseLeave={() => setMenu(false)}>
              <p className="font-bold text-ink">Chat rules</p>
              <ol className="mt-2 list-decimal space-y-1 pl-5 text-gray-700">
                <li>Be nice to each other.</li>
                <li>No spam, referral links or begging.</li>
                <li>Never share passwords or personal info.</li>
                <li>Staff will never ask for your password.</li>
              </ol>
            </div>
          )}
        </div>
      </div>

      {!state ? (
        <div className="flex-1 p-4 text-[14px] text-gray-500">Loading chat…</div>
      ) : !state.unlocked ? (
        <Locked earned={state.earned} unlockAt={state.unlockAt} />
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
            className="fd-scroll relative flex min-h-[220px] flex-[1_1_0px] flex-col gap-2 overflow-y-auto px-3.5 py-3"
          >
            {msgs.length === 0 && <p className="text-gray-500">No messages yet. Say hello!</p>}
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
            <button type="button" onClick={toBottom} className="fd-btn absolute bottom-[76px] left-1/2 -translate-x-1/2 px-4 py-1.5 text-[13px]">
              {unseen} new
            </button>
          )}

          {/* message box */}
          <div className="border-t border-line">
            {err && <p role="alert" className="px-3.5 pt-2 text-red-300">{err}</p>}
            {!state.canPost ? (
              <p className="px-3.5 py-3 text-gray-700">{state.reason || "You can't post right now."}</p>
            ) : (
              <form onSubmit={send} className="relative flex">
                <input
                  ref={input}
                  value={text}
                  onChange={(e) => setText(e.target.value)}
                  maxLength={300}
                  aria-label="Message"
                  placeholder="Write a message"
                  className="h-11 min-w-0 flex-1 bg-deep pl-3.5 text-[16px] text-ink outline-none focus:bg-panel-on md:text-[14px]"
                />
                <button type="button" onClick={() => setEmoji((v) => !v)} aria-label="Emoji" aria-expanded={emoji} className="bg-deep px-2.5 text-[20px] leading-none text-gray-700 hover:text-gold">☺</button>
                <button disabled={busy || !text.trim()} className="bg-brand-600 px-4 font-head text-[13px] font-bold transition-colors hover:bg-brand-700 disabled:opacity-60">Send</button>
                {emoji && (
                  <div className="absolute bottom-[48px] right-1 z-20 grid w-[232px] grid-cols-6 rounded-[14px] border border-line bg-pop p-1.5">
                    <button
                      type="button"
                      disabled={!state.canFly}
                      aria-label={state.canFly ? "FlyDollar emoji" : `FlyDollar emoji, unlocks at ${FLY_UNLOCK.toLocaleString()} points`}
                      onClick={() => { setText((t) => t + FLY); input.current?.focus(); }}
                      className="relative p-1.5 text-[20px] leading-none hover:bg-gray-100 disabled:cursor-not-allowed"
                    >
                      <FlyEmoji className={state.canFly ? "" : "opacity-40"} />
                      {!state.canFly && (
                        <svg viewBox="0 0 24 24" aria-hidden className="absolute bottom-0.5 right-0.5 h-3.5 w-3.5 text-gold" fill="currentColor"><path d="M6 10V8a6 6 0 0 1 12 0v2h1v11H5V10zm3 0h6V8a3 3 0 0 0-6 0z" /></svg>
                      )}
                    </button>
                    {EMOJI.map((e) => (
                      <button key={e} type="button" onClick={() => { setText((t) => t + e); input.current?.focus(); }} className="p-1.5 text-[20px] leading-none hover:bg-gray-100">
                        {e}
                      </button>
                    ))}
                    {!state.canFly && (
                      <p className="col-span-6 mt-1 flex items-center gap-1.5 border-t border-line px-1 pt-1.5 text-[12px] text-gray-700">
                        <FlyEmoji /> Earn {Math.ceil(FLY_UNLOCK - state.earned).toLocaleString()} more points to unlock
                      </p>
                    )}
                  </div>
                )}
              </form>
            )}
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
    <div className={`group relative max-w-[92%] rounded-[14px] px-3 py-2 ${mine ? "self-end bg-[#2A2D37]" : "self-start bg-panel-on"} ${pingsMe ? "outline outline-1 outline-gold-note" : ""}`}>
      <div className="flex flex-wrap items-center gap-x-1.5 text-[13px]" title={new Date(m.created_at).toLocaleString()}>
        <Flag code={m.country} className="h-[11px] w-4" />
        <button type="button" onClick={onName} title="Options" className={`max-w-[130px] truncate font-bold hover:underline ${mine ? "text-white" : admin ? "text-brand-500" : nameColor(m.user_id)}`}>
          {m.name}
        </button>
        {admin ? (
          <span className="rounded-full bg-brand-600 px-1.5 text-[12px] font-semibold text-white">Owner</span>
        ) : m.chatRole === "mod" ? (
          <span className="rounded-full bg-gold-note px-1.5 text-[12px] font-semibold text-gold-ink">Mod</span>
        ) : (
          <span className="text-[12px] text-gray-600" title={`Level ${m.level}`}>Lv {m.level}</span>
        )}
        {staff && m.muted && <span className="text-[12px] text-gray-600">(muted)</span>}
        <span className="text-[12px] text-gray-600">{time}</span>
        {canDelete && (
          <button type="button" onClick={onDelete} className="text-[12px] text-[#FF8A96] opacity-0 hover:underline focus:opacity-100 group-hover:opacity-100">
            Delete
          </button>
        )}
      </div>
      <p className="break-words">{highlight(m.body)}</p>
    </div>
  );
}

const NAME_COLORS = ["text-[#8CC8FF]", "text-[#8FE0B8]", "text-[#D9B0FF]", "text-[#FFBE85]", "text-[#7FDCE0]", "text-[#FFADC8]", "text-[#DDD98A]"];
const nameColor = (id: number) => NAME_COLORS[id % NAME_COLORS.length];

/** Makes @mentions stand out and draws the FlyDollar emoji. */
function highlight(body: string) {
  return body.split(/(:fly:|@[\p{L}\p{N}_.\-]{2,40})/gu).map((part, i) =>
    part === FLY ? <FlyEmoji key={i} />
    : part.startsWith("@") ? <span key={i} className="font-semibold text-brand-300">{part}</span> : <React.Fragment key={i}>{part}</React.Fragment>
  );
}

function Locked({ earned, unlockAt }: { earned: number; unlockAt: number }) {
  const have = Math.max(0, Math.floor(earned));
  const pct = Math.min(1, have / unlockAt);
  const left = Math.max(0, unlockAt - have);
  const R = 46;
  const C = 2 * Math.PI * R;
  return (
    <div className="flex min-h-[220px] flex-1 flex-col items-center justify-center px-5 py-6 text-center">
      <div className={`relative h-24 w-24`}>
        <svg viewBox="0 0 108 108" className="h-full w-full -rotate-90">
          <circle cx="54" cy="54" r={R} fill="none" stroke="#1C1E25" strokeWidth="8" />
          <circle cx="54" cy="54" r={R} fill="none" stroke="#FF5468" strokeWidth="8" strokeDasharray={C} strokeDashoffset={C * (1 - pct)} />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <svg viewBox="0 0 24 24" className="h-6 w-6 text-gold" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            <rect x="4.5" y="10.5" width="15" height="10" rx="2.5" /><path d="M8 10.5V7.5a4 4 0 0 1 8 0v3" />
          </svg>
          <span className="mt-0.5 text-[13px] font-bold">{Math.round(pct * 100)}%</span>
        </div>
      </div>
      <p className="mt-5 text-[18px] font-head font-bold leading-tight">Chat unlocks at {unlockAt.toLocaleString()} points</p>
      <p className="mt-2 max-w-[36ch] text-[14px] text-gray-700">
        <b className="text-brand-300">{left.toLocaleString()} pts</b> to go. Points from surveys and offers count.
      </p>
      <Link href="/home" className="fd-btn mt-4 px-5 py-2 text-[14px]">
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
  const item = "block w-full px-3 py-2 text-left hover:bg-gray-100";
  return (
    <>
      <div className="fixed inset-0 z-20" onClick={onClose} />
      <div
        className="absolute z-30 w-40 border border-line bg-pop py-1 text-[14px]"
        style={{ left: Math.max(4, Math.min(x, 80)), top: y + 2 }}
      >
        <p className="truncate border-b border-line px-4 py-1.5 text-[13px] text-gray-500">{m.name}</p>
        <button type="button" className={item} onClick={onReply}>Reply</button>
        {canMute && (m.muted ? (
          <button type="button" className={item} onClick={() => onAction("unmute")}>Unmute</button>
        ) : (
          <button type="button" className={item} onClick={() => onAction("mute")}>Mute</button>
        ))}
        {canMod && (m.chatRole === "mod" ? (
          <button type="button" className={item} onClick={() => onAction("unmod")}>Remove MOD</button>
        ) : (
          <button type="button" className={`${item} text-gold`} onClick={() => onAction("mod")}>Make MOD</button>
        ))}
      </div>
    </>
  );
}
