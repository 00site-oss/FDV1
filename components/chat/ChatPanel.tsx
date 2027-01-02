"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { api } from "@/lib/client";
import Flag from "@/components/Flag";
import Medal from "@/components/Medal";
import MemberCard from "./MemberCard";
import { useAuth } from "@/components/providers/AuthProvider";
import { FLY, FLY_UNLOCK } from "@/lib/chatEmoji";
import { CHAT_TIER, RANKS } from "@/lib/rank";

export type ChatMsg = {
  id: number; body: string; created_at: string; user_id: number; role: string; name: string; country: string; tier: number;
  chatRole: Role; muted?: boolean;
};
export type Role = "owner" | "mod" | "user";
type ChatRes = {
  unlocked: boolean; canPost: boolean; canFly: boolean; earned: number; score: number; reason: string; isAdmin: boolean;
  me: number; online: number; myRole: Role; canDeleteOwn: boolean; messages: ChatMsg[]; removed?: number[];
};
type ChatState = Omit<ChatRes, "messages" | "removed">;

const EMOJI = ["😀", "😂", "🥲", "😍", "😎", "🤔", "😅", "😭", "😡", "🥳", "👍", "👎", "👏", "🙏", "💪", "🔥", "💯", "🎉", "💰", "💸", "🪙", "🤑", "✅", "❌", "⏳", "👀", "❤️", "💙", "🚀", "⭐"];

/** The BNDBUX emoji, sized like the emoji characters around it. */
const FlyEmoji = ({ className = "" }: { className?: string }) => (
  // eslint-disable-next-line @next/next/no-img-element
  <img src="/mark.svg" alt="BNDBUX emoji" title="BNDBUX" draggable={false} className={`inline-block h-[1.25em] w-[1.25em] object-contain align-[-0.25em] ${className}`} />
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

  const [who, setWho] = useState<ChatMsg | null>(null);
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
      <div className="relative flex items-center gap-2 border-b border-line px-4">
        {tabs}
        <span className="flex items-center gap-1.5 whitespace-nowrap text-[12px] text-gray-500">
          <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
          {state ? `${state.online.toLocaleString()} online` : "…"}
        </span>
        <div className="relative">
          <button type="button" onClick={() => setMenu((v) => !v)} aria-expanded={menu} className="py-1 pl-1 text-[12px] font-medium text-brand-400 hover:underline">
            Rules
          </button>
          {menu && (
            <div className="absolute right-0 top-10 z-20 w-64 rounded-[12px] border border-line bg-pop p-4 text-[13px]" onMouseLeave={() => setMenu(false)}>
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
        <Locked score={state.score} />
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
            className="fd-scroll relative flex min-h-[220px] flex-[1_1_0px] flex-col overflow-y-auto overflow-x-hidden px-3 pb-3"
          >
            {msgs.length === 0 && <p className="m-auto text-gray-500">No messages yet. Say hello!</p>}
            {msgs.length > 0 && <span aria-hidden className="mt-auto" />}
            {msgs.map((m, i) => (
              <Row
                key={m.id}
                m={m}
                before={msgs[i - 1]}
                canDelete={state.myRole === "owner" || (m.user_id === state.me && state.canDeleteOwn)}
                mine={m.user_id === state.me}
                staff={state.myRole !== "user"}
                onUser={() => setWho(m)}
                meName={meName}
              />
            ))}
          </div>

          {unseen > 0 && (
            <button type="button" onClick={toBottom} className="fd-btn absolute bottom-[68px] left-1/2 -translate-x-1/2 px-4 py-1.5 text-[13px]">
              {unseen} new
            </button>
          )}

          {who && (
            <MemberCard
              m={who}
              me={state.me}
              myRole={state.myRole}
              onClose={() => setWho(null)}
              onReply={() => { mention(who.name); setWho(null); }}
              onAction={(a) => moderate(who.user_id, a)}
              onDelete={state.myRole === "owner" || (who.user_id === state.me && state.canDeleteOwn) ? () => { setWho(null); remove(who.id); } : undefined}
            />
          )}

          {/* message box */}
          <div className="px-3 pb-3 pt-1">
            {err && <p role="alert" className="px-1 pb-1.5 text-[13px] text-red-300">{err}</p>}
            {!state.canPost ? (
              <p className="rounded-[14px] bg-deep px-3.5 py-2.5 text-[13px] text-gray-700">{state.reason || "You can't post right now."}</p>
            ) : (
              <form onSubmit={send} className="relative flex items-center rounded-full border border-line bg-deep pr-1 transition-colors focus-within:border-field">
                <input
                  ref={input}
                  value={text}
                  onChange={(e) => setText(e.target.value)}
                  maxLength={300}
                  aria-label="Message"
                  placeholder="Write a message"
                  className="h-11 min-w-0 flex-1 bg-transparent pl-4 text-[16px] text-ink outline-none md:text-[14px]"
                />
                <button type="button" onClick={() => setEmoji((v) => !v)} aria-label="Emoji" aria-expanded={emoji} className="px-2 py-1.5 text-gray-600 hover:text-gold"><svg viewBox="0 0 24 24" aria-hidden className="h-[21px] w-[21px]" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"><circle cx="12" cy="12" r="9" /><path d="M8.500 14.500c1.800 2.300 5.200 2.300 7 0M9 9.500h.01M15 9.500h.01" /></svg></button>
                <SendButton disabled={busy || !text.trim()} />
                {emoji && (
                  <div className="absolute bottom-[52px] right-0 z-20 grid w-[232px] grid-cols-6 rounded-[14px] border border-line bg-pop p-1.5 shadow-[0_8px_24px_rgba(0,0,0,.45)]">
                    <button
                      type="button"
                      disabled={!state.canFly}
                      aria-label={state.canFly ? "BNDBUX emoji" : `BNDBUX emoji, unlocks at ${FLY_UNLOCK.toLocaleString()} points`}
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

/** The round arrow at the end of the message box. */
export const SendButton = ({ disabled }: { disabled: boolean }) => (
  <button disabled={disabled} aria-label="Send" title="Send" className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-brand-600 text-[#E6EDFF] transition-colors hover:bg-[#3A6BF5] disabled:bg-transparent disabled:text-gray-500">
    <svg viewBox="0 0 24 24" aria-hidden className="h-[18px] w-[18px]" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"><path d="M12 19V5M5.500 11.500 12 5l6.500 6.500" /></svg>
  </button>
);

const day = (at: string) => new Date(at).toDateString();
/** "Today", "Yesterday" or "Dec 24". */
function dayName(at: string) {
  if (day(at) === new Date().toDateString()) return "Today";
  if (day(at) === new Date(Date.now() - 86400000).toDateString()) return "Yesterday";
  return new Date(at).toLocaleDateString("en-US", { month: "short", day: "numeric" });
}
/** Written by the same member within 5 minutes: shown under the message before it, without the name again. */
const follows = (m: ChatMsg, before?: ChatMsg) =>
  !!before && before.user_id === m.user_id && day(before.created_at) === day(m.created_at) && Date.parse(m.created_at) - Date.parse(before.created_at) < 300000;

/**
 * One message: your own on the right in blue, everyone else's on the left with a round picture and the name above.
 * The picture, the name and the dots open the member's card (the dots are for deleting that one message).
 */
function Row({ m, before, mine, staff, canDelete, onUser, meName }: { m: ChatMsg; before?: ChatMsg; mine: boolean; staff: boolean; canDelete: boolean; onUser: () => void; meName?: string }) {
  const pingsMe = !!meName && !mine && m.body.toLowerCase().includes(`@${meName.toLowerCase()}`);
  const owner = m.chatRole === "owner";
  const rank = RANKS[m.tier - 1];
  const newDay = !before || day(before.created_at) !== day(m.created_at);
  const same = follows(m, before);
  const time = new Date(m.created_at).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
  const tag = "rounded-full px-1.5 text-[10px] font-semibold leading-[16px]";
  const dots = canDelete && (
    <button type="button" onClick={onUser} aria-label="Message options" className="shrink-0 self-center rounded-full p-1 text-gray-500 opacity-60 transition-opacity hover:text-ink hover:opacity-100 focus-visible:opacity-100 md:opacity-0 md:group-hover:opacity-100">
      <svg viewBox="0 0 24 24" aria-hidden className="h-4 w-4" fill="currentColor"><circle cx="5" cy="12" r="2" /><circle cx="12" cy="12" r="2" /><circle cx="19" cy="12" r="2" /></svg>
    </button>
  );
  const bubble = "min-w-0 break-words rounded-[16px] px-3 py-[7px] leading-[1.4]";
  return (
    <>
      {newDay && <p className="my-3 text-center text-[11px] text-gray-500">{dayName(m.created_at)}</p>}
      {mine ? (
        <div className={`group flex justify-end gap-1 pl-10 ${same ? "mt-[3px]" : newDay ? "" : "mt-3"}`} title={time}>
          {dots}
          <p className={`${bubble} rounded-br-[5px] bg-brand-600 text-[#E6EDFF]`}>{highlight(m.body, true)}</p>
        </div>
      ) : (
        <div className={`group flex items-end gap-2 pr-6 ${same ? "mt-[3px]" : newDay ? "" : "mt-3"}`} title={time}>
          {same ? <span aria-hidden className="w-[30px] shrink-0" /> : (
            <button type="button" onClick={onUser} aria-label={`Profile of ${m.name}`} className={`flex h-[30px] w-[30px] shrink-0 items-center justify-center self-start overflow-hidden rounded-full bg-panel-on font-head text-[13px] font-bold ${nameColor(m.user_id)}`}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              {owner ? <img src="/mark.svg" alt="" className="h-full w-full" /> : m.name.trim().charAt(0).toUpperCase()}
            </button>
          )}
          <div className="flex min-w-0 flex-col items-start">
            {!same && (
              <p className="mb-1 flex max-w-full items-center gap-1.5 text-[12px] leading-none">
                <button type="button" onClick={onUser} className={`truncate py-0.5 font-semibold hover:underline ${owner ? "text-brand-400" : nameColor(m.user_id)}`}>{m.name}</button>
                {owner ? <span className={`${tag} bg-gold text-gold-ink`}>Owner</span> : m.chatRole === "mod" ? <span className={`${tag} border border-gold text-gold`}>Mod</span> : rank && <span title={`${rank.name} rank`}><Medal color={rank.color} className="h-[14px] w-[14px]" /></span>}
                {m.country && <Flag code={m.country} className="h-[9px] w-[13px]" />}
                {staff && m.muted && <span className="text-[11px] text-gray-500">muted</span>}
                <span className="shrink-0 text-[11px] text-gray-500">{time}</span>
              </p>
            )}
            <div className="flex max-w-full gap-1">
              <p className={`${bubble} rounded-tl-[5px] bg-[#22305C] ${pingsMe ? "ring-1 ring-gold" : ""}`}>{highlight(m.body)}</p>
              {dots}
            </div>
          </div>
        </div>
      )}
    </>
  );
}

const NAME_COLORS = ["text-[#8CC8FF]", "text-[#8FE0B8]", "text-[#D9B0FF]", "text-[#FFBE85]", "text-[#7FDCE0]", "text-[#FFADC8]", "text-[#DDD98A]"];
export const nameColor = (id: number) => NAME_COLORS[id % NAME_COLORS.length];

/** Makes @mentions stand out and draws the BNDBUX emoji. */
function highlight(body: string, mine = false) {
  return body.split(/(:fly:|@[\p{L}\p{N}_.\-]{2,40})/gu).map((part, i) =>
    part === FLY ? <FlyEmoji key={i} className={mine ? "rounded-[4px] ring-1 ring-[#E6EDFF]/60" : ""} />
    : part.startsWith("@") ? <span key={i} className={`font-semibold ${mine ? "" : "text-brand-300"}`}>{part}</span> : <React.Fragment key={i}>{part}</React.Fragment>
  );
}

/** What members below the needed rank see instead of the chat. */
function Locked({ score }: { score: number }) {
  const need = RANKS[CHAT_TIER - 1];
  return (
    <div className="flex min-h-[220px] flex-1 flex-col items-center justify-center px-6 py-6 text-center">
      <Medal color={need.color} className="h-14 w-14" />
      <p className="mt-3 font-head text-[17px] font-bold leading-tight">Chat is for {need.name} and higher</p>
      <span aria-hidden className="mt-4 block h-2 w-full max-w-[220px] overflow-hidden rounded-full bg-[#1B2947]">
        <span className="block h-full rounded-full bg-gold-note" style={{ width: `${Math.min(100, Math.round((score / need.at) * 100))}%` }} />
      </span>
      <p className="mt-2 text-[14px] text-gray-700">You have {score} of {need.at} rank points. Get credited for offers to reach {need.name}.</p>
      <Link href="/profile.cgi" className="fd-btn mt-4 px-5 py-2 text-[14px]">See your rank</Link>
    </div>
  );
}
