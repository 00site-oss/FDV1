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
      <div className="relative flex items-center gap-2 border-b gl-line gl-cell px-3">
        {tabs}
        <span className="flex items-center gap-1.5 whitespace-nowrap text-[13px] font-medium text-[#8FE9FF]">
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
            className="fd-scroll relative flex min-h-[220px] flex-[1_1_0px] flex-col gap-2.5 overflow-y-auto overflow-x-hidden p-3"
          >
            {msgs.length === 0 && <p className="text-gray-500">No messages yet. Say hello!</p>}
            {msgs.map((m) => (
              <Row
                key={m.id}
                m={m}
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
          <div className="gl-foot border-t gl-line">
            {err && <p role="alert" className="px-3.5 pt-2 text-[#FFB3BA]">{err}</p>}
            {!state.canPost ? (
              <p className="px-3.5 py-3 text-gray-700">{state.reason || "You can't post right now."}</p>
            ) : (
              <form onSubmit={send} className="relative flex gap-2 p-2">
                <div className="flex min-w-0 flex-1 overflow-hidden rounded-[4px] border border-field bg-deep">
                <input
                  ref={input}
                  value={text}
                  onChange={(e) => setText(e.target.value)}
                  maxLength={300}
                  aria-label="Message"
                  placeholder="Write a message"
                  className="h-10 min-w-0 flex-1 bg-transparent pl-3 text-[16px] text-ink outline-none md:text-[14px]"
                />
                <button type="button" onClick={() => setEmoji((v) => !v)} aria-label="Emoji" aria-expanded={emoji} className="px-2.5 text-[20px] leading-none text-gray-700 hover:text-gold">☺</button>
                </div>
                <SendButton disabled={busy || !text.trim()} />
                {emoji && (
                  <div className="absolute bottom-[58px] right-1 z-20 grid w-[232px] grid-cols-6 border border-line bg-pop p-1.5">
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
  <button disabled={disabled} aria-label="Send" title="Send" className="gl-cell-on flex w-[42px] shrink-0 items-center justify-center rounded-[4px] text-[#FFC27A] transition-[filter] enabled:hover:brightness-110 disabled:opacity-60">
    <svg viewBox="0 0 24 24" aria-hidden className="h-[19px] w-[19px]" fill="currentColor"><path d="M3 20.5 21.5 12 3 3.5v6.6l11 1.9-11 1.9z" /></svg>
  </button>
);

/**
 * One message on a stepped line: a box with avatar and rank badge, then a step up to the flag and the message.
 * The avatar and the name open the member's card. Hovering shows when it was written.
 */
function Row({ m, mine, staff, onUser, meName }: { m: ChatMsg; mine: boolean; staff: boolean; onUser: () => void; meName?: string }) {
  const pingsMe = !!meName && !mine && m.body.toLowerCase().includes(`@${meName.toLowerCase()}`);
  const owner = m.chatRole === "owner";
  const rank = RANKS[m.tier - 1];
  return (
    <div className="group relative flex items-start">
      <span className="flex h-[38px] shrink-0 items-center rounded-[4px] border border-[#8FAFD0] bg-white/10 p-[3px]">
        <button type="button" onClick={onUser} aria-label={`Profile of ${m.name}`} className={`flex h-[30px] w-[32px] items-center justify-center rounded-[3px] font-head text-[15px] font-bold text-white transition-[filter] hover:brightness-110 ${owner ? "gl-ava-logo" : "gl-ava"}`}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {owner ? <img src="/mark.svg" alt="" className="h-[16px] w-auto" /> : m.name.trim().charAt(0).toUpperCase()}
        </button>
        <span title={owner ? "Owner" : rank ? `${rank.name} rank` : "No rank"} className="flex w-[30px] items-center justify-center">
          {owner ? <svg viewBox="0 0 24 24" role="img" aria-label="Owner" className="h-[19px] w-[19px]" fill="#FFC53D" stroke="#FFF0B8" strokeWidth=".8"><path d="m12 2.5 2.9 6.3 6.9.8-5.100 4.700 1.400 6.800L12 17.700l-6.100 3.400 1.400-6.800L2.200 9.600l6.900-.8z" /></svg> : rank ? <Medal solid color={rank.color} className="h-[21px] w-[21px]" /> : null}
        </span>
      </span>
      <span className="flex h-[38px] w-[36px] shrink-0 items-center justify-center border-t border-[#7C9FC4]/70"><Flag code={m.country} className="h-[14px] w-[20px]" /></span>
      <p className={`min-h-[38px] min-w-0 flex-1 break-words border-l border-t border-[#7C9FC4]/70 py-[8px] pl-2.5 pr-1 leading-[1.45] ${pingsMe ? "bg-white/15" : ""}`}>
        <button type="button" onClick={onUser} className={`mr-1.5 font-bold hover:underline ${owner ? "text-[#FFA04A]" : "text-white"}`}>{m.name}</button>
        {m.chatRole === "mod" && <span className="mr-1.5 text-[12px] font-semibold text-gold">Mod</span>}
        {staff && m.muted && <span className="mr-1.5 text-[12px] text-gray-600">(muted)</span>}
        {highlight(m.body)}
      </p>
      <time dateTime={m.created_at} className="pointer-events-none absolute -top-2.5 right-0 z-10 rounded-[3px] border border-[#8FAFD0] bg-[#3A618F] px-2 py-0.5 text-[12px] opacity-0 transition-opacity group-hover:opacity-100">{new Date(m.created_at).toLocaleString()}</time>
    </div>
  );
}

/** Makes @mentions stand out and draws the FlyDollar emoji. */
function highlight(body: string) {
  return body.split(/(:fly:|@[\p{L}\p{N}_.\-]{2,40})/gu).map((part, i) =>
    part === FLY ? <FlyEmoji key={i} />
    : part.startsWith("@") ? <span key={i} className="font-semibold text-gold">{part}</span> : <React.Fragment key={i}>{part}</React.Fragment>
  );
}

/** What members below the needed rank see instead of the chat. */
function Locked({ score }: { score: number }) {
  const need = RANKS[CHAT_TIER - 1];
  return (
    <div className="flex min-h-[220px] flex-1 flex-col items-center justify-center px-6 py-6 text-center">
      <Medal solid color={need.color} className="h-14 w-14" />
      <p className="mt-3 font-head text-[17px] font-bold leading-tight">Chat is for {need.name} and higher</p>
      <span aria-hidden className="mt-4 block h-2 w-full max-w-[220px] overflow-hidden rounded-full bg-[#0D2F5E]">
        <span className="block h-full rounded-full bg-gold-note" style={{ width: `${Math.min(100, Math.round((score / need.at) * 100))}%` }} />
      </span>
      <p className="mt-2 text-[14px] text-gray-700">You have {score} of {need.at} rank points. Get credited for offers to reach {need.name}.</p>
      <Link href="/profile" className="fd-btn mt-4 px-5 py-2 text-[14px]">See your rank</Link>
    </div>
  );
}
