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

/** The members' chat room. Shown inside ChatDock; it only asks for new messages while `active` (open). */
export default function ChatPanel({ active, tabs, close }: { active: boolean; tabs: React.ReactNode; close: React.ReactNode }) {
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
    if (!active) return;
    poll();
    const t = setInterval(poll, 3000);
    const vis = () => !document.hidden && poll();
    document.addEventListener("visibilitychange", vis);
    return () => { clearInterval(t); document.removeEventListener("visibilitychange", vis); };
  }, [poll, active]);

  useEffect(() => {
    const el = box.current;
    if (el && stick.current) el.scrollTop = el.scrollHeight;
  }, [msgs, active]);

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
      <div className="relative flex items-center gap-2 border-b border-line px-3.5">
        {tabs}
        <span className="flex items-center gap-1.5 whitespace-nowrap text-[13px] font-medium text-gray-700">
          <span className="h-2 w-2 rounded-full bg-emerald-400" />
          {state ? `${state.online.toLocaleString()} online` : "…"}
        </span>
        <div className="relative">
          <button type="button" onClick={() => setMenu((v) => !v)} aria-expanded={menu} className="py-1 pl-1 text-[13px] font-medium text-brand-400 hover:underline">
            Rules
          </button>
          {menu && (
            <div className="absolute right-0 top-10 z-20 w-64 border border-line bg-pop p-4 text-[13px]" onMouseLeave={() => setMenu(false)}>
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
        {close}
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
            className="fd-scroll relative flex min-h-[220px] flex-[1_1_0px] flex-col gap-2.5 overflow-y-auto overflow-x-hidden p-3"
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
                onDelete={state.myRole === "owner" || (who.m.user_id === state.me && state.canDeleteOwn) ? () => { setWho(null); remove(who.m.id); } : undefined}
              />
            )}
            {msgs.map((m) => (
              <Row
                key={m.id}
                m={m}
                mine={m.user_id === state.me}
                staff={state.myRole !== "user"}
                onUser={(e) => {
                  const r = (e.currentTarget as HTMLElement).getBoundingClientRect();
                  const host = box.current?.getBoundingClientRect();
                  setWho({ m, x: r.left - (host?.left ?? 0), y: r.bottom - (host?.top ?? 0) + (box.current?.scrollTop ?? 0) });
                }}
                meName={meName}
              />
            ))}
          </div>

          {unseen > 0 && (
            <button type="button" onClick={toBottom} className="fd-btn absolute bottom-[60px] left-1/2 -translate-x-1/2 px-4 py-1.5 text-[13px]">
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
                  className="h-11 min-w-0 flex-1 bg-deep pl-3.5 text-[16px] text-ink outline-none md:text-[14px]"
                />
                <button type="button" onClick={() => setEmoji((v) => !v)} aria-label="Emoji" aria-expanded={emoji} className="bg-deep px-2.5 text-[20px] leading-none text-gray-700 hover:text-gold">☺</button>
                <SendButton disabled={busy || !text.trim()} />
                {emoji && (
                  <div className="absolute bottom-[48px] right-1 z-20 grid w-[232px] grid-cols-6 border border-line bg-pop p-1.5">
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

/** The arrow at the end of the message box. */
export const SendButton = ({ disabled }: { disabled: boolean }) => (
  <button disabled={disabled} aria-label="Send" title="Send" className="flex w-11 shrink-0 items-center justify-center bg-deep text-brand-500 transition-colors hover:text-white disabled:text-gray-500">
    <svg viewBox="0 0 24 24" aria-hidden className="h-[19px] w-[19px]" fill="currentColor"><path d="M3 20.5 21.5 12 3 3.5v6.6l11 1.9-11 1.9z" /></svg>
  </button>
);

/**
 * One message on a stepped line: avatar box, level on the low line, then a step up to the flag and the message.
 * The avatar and the name open the member's menu.
 */
function Row({ m, mine, staff, onUser, meName }: { m: ChatMsg; mine: boolean; staff: boolean; onUser: (e: React.MouseEvent) => void; meName?: string }) {
  const pingsMe = !!meName && !mine && m.body.toLowerCase().includes(`@${meName.toLowerCase()}`);
  const owner = m.chatRole === "owner";
  const box = "flex h-[34px] shrink-0 items-center justify-center border-[#4A629A]";
  return (
    <div className="flex items-start" title={new Date(m.created_at).toLocaleString()}>
      <button type="button" onClick={onUser} aria-label={`Options for ${m.name}`} className={`${box} w-[34px] border font-head text-[15px] font-bold hover:bg-panel-on ${mine ? "bg-[#2F4A8C]" : nameColor(m.user_id)}`}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {owner ? <img src="/mark.svg" alt="" className="h-[15px] w-auto" /> : m.name.trim().charAt(0).toUpperCase()}
      </button>
      <span title={owner ? "Owner" : `Level ${m.level}`} className={`${box} w-[30px] border-b text-[13px] font-semibold text-gold`}>
        {owner ? <svg viewBox="0 0 24 24" role="img" aria-label="Owner" className="h-[14px] w-[14px]" fill="currentColor"><path d="m12 2.5 2.9 6.3 6.9.8-5.100 4.700 1.400 6.800L12 17.700l-6.100 3.400 1.400-6.800L2.200 9.600l6.900-.8z" /></svg> : m.level}
      </span>
      <span className={`${box} w-[34px] border-l border-t`}><Flag code={m.country} className="h-[12px] w-[17px]" /></span>
      <p className={`min-h-[34px] min-w-0 flex-1 break-words border-l border-t border-[#4A629A] py-[6px] pl-2.5 pr-1 leading-[1.45] ${pingsMe ? "bg-gold-note/10" : ""}`}>
        <button type="button" onClick={onUser} className={`mr-1.5 font-bold hover:underline ${mine ? "text-ink" : owner ? "text-brand-500" : nameColor(m.user_id)}`}>{m.name}</button>
        {m.chatRole === "mod" && <span className="mr-1.5 text-[12px] font-semibold text-gold">Mod</span>}
        {staff && m.muted && <span className="mr-1.5 text-[12px] text-gray-600">(muted)</span>}
        {highlight(m.body)}
      </p>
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
          <circle cx="54" cy="54" r={R} fill="none" stroke="#24365F" strokeWidth="8" />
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

/** Pops up under a name or avatar: when it was written, Reply for everyone; Delete where allowed; Mute/Unmute for MODs and the owner; Make/Remove MOD for the owner. */
function UserMenu({
  m, x, y, me, myRole, onClose, onReply, onAction, onDelete,
}: {
  m: ChatMsg; x: number; y: number; me: number; myRole: Role;
  onClose: () => void; onReply: () => void; onAction: (a: "mute" | "unmute" | "mod" | "unmod") => void; onDelete?: () => void;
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
        <p className="truncate border-b border-line px-3 py-1.5 text-[13px] text-gray-500">{new Date(m.created_at).toLocaleString([], { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}</p>
        <button type="button" className={item} onClick={onReply}>Reply</button>
        {onDelete && <button type="button" className={`${item} text-[#FF8A96]`} onClick={onDelete}>Delete</button>}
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
