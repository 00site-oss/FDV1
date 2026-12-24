"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { api } from "@/lib/client";
import Flag from "@/components/Flag";
import { useAuth } from "@/components/providers/AuthProvider";
import { FLY, FLY_UNLOCK } from "@/lib/chatEmoji";
import { openSupport } from "./openSupport";
import { REACTIONS } from "@/lib/chatReactions";
import { Avatar, DaySplit, SendButton, bubble, clock, composer, composerInput, dayLabel, personColor } from "./parts";

export type ChatMsg = {
  id: number; body: string; created_at: string; user_id: number; role: string; name: string; country: string; level: number;
  chatRole: Role; muted?: boolean; reply: { id: number; name: string; body: string } | null;
  removed?: "staff" | "self" | null; // the text is gone, a short notice is shown instead
};
type Role = "owner" | "mod" | "user";
type Note = { id: number; action: string; actor: string; target: string; created_at: string };
type Reactions = Record<number, { emoji: string; n: number; me: boolean }[]>;
type ChatRes = {
  unlocked: boolean; canPost: boolean; canFly: boolean; earned: number; reason: string; unlockAt: number; isAdmin: boolean;
  me: number; online: number; myRole: Role; canDeleteOwn: boolean; messages: ChatMsg[]; removed?: { id: number; by: "staff" | "self" | null }[]; reactions?: Reactions; notes?: Note[];
};
type ChatState = Omit<ChatRes, "messages" | "removed" | "reactions" | "notes">;

const EMOJI = ["😀", "😂", "🥲", "😍", "😎", "🤔", "😅", "😭", "😡", "🥳", "👍", "👎", "👏", "🙏", "💪", "🔥", "💯", "🎉", "💰", "💸", "🪙", "🤑", "✅", "❌", "⏳", "👀", "❤️", "💙", "🚀", "⭐"];

/** The FlyDollar emoji, sized like the emoji characters around it. */
const FlyEmoji = ({ className = "" }: { className?: string }) => (
  // eslint-disable-next-line @next/next/no-img-element
  <img src="/emoji-fly.svg" alt="FlyDollar emoji" title="FlyDollar" draggable={false} className={`inline-block h-[1.25em] w-[1.25em] object-contain align-[-0.25em] ${className}`} />
);

/** The members' chat room. Shown inside SidePanel, which gives it its height. */
export default function ChatPanel({ head }: { head: React.ReactNode }) {
  const { user, banned } = useAuth();
  const meName = user ? user.name || user.email.split("@")[0] : undefined;
  const [state, setState] = useState<ChatState | null>(null);
  const [msgs, setMsgs] = useState<ChatMsg[]>([]);
  const [text, setText] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const [emoji, setEmoji] = useState(false);
  const [menu, setMenu] = useState(false);
  const [notes, setNotes] = useState<Note[]>([]); // what staff did, only sent to staff
  const [reactions, setReactions] = useState<Reactions>({});
  const [replyTo, setReplyTo] = useState<ChatMsg | null>(null);
  const [active, setActive] = useState<number | null>(null); // message with its action bar open
  const [unseen, setUnseen] = useState(0);
  const last = useRef(0);
  const box = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const stick = useRef(true);

  const poll = useCallback(async () => {
    if (typeof document !== "undefined" && document.hidden && last.current) return;
    try {
      const { messages, removed, reactions, notes, ...s } = await api<ChatRes>(`/api/chat?after=${last.current}`);
      setState(s);
      setReactions(reactions ?? {});
      setNotes((old) => (notes && notes[0]?.id !== old[0]?.id ? notes : old));
      if (messages.length || removed?.length) {
        setMsgs((old) => {
          const gone = new Map((removed ?? []).map((x) => [x.id, x.by]));
          const fresh = messages.filter((m) => !old.some((o) => o.id === m.id));
          const kept = old.filter((m) => !gone.has(m.id) || gone.get(m.id)).map((m) => (gone.has(m.id) && !m.removed ? { ...m, body: "", reply: null, removed: gone.get(m.id) } : m));
          return [...kept, ...fresh].slice(-200);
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
  }, [msgs, reactions, notes]);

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
      await api("/api/chat", { body: { body: text, replyTo: replyTo?.id } });
      setText("");
      setReplyTo(null);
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
    try { await api(`/api/chat/${id}`, { method: "DELETE" }); } catch (e) { return setErr((e as Error).message); }
    setMsgs((list) => list.map((x) => (x.id === id ? { ...x, body: "", reply: null, removed: x.user_id === state?.me ? "self" : "staff" } : x)));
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
      poll();
    } catch (e) {
      setErr((e as Error).message);
    }
  };

  const reply = (m: ChatMsg) => { setReplyTo(m); setActive(null); setWho(null); input.current?.focus(); };
  const react = async (id: number, emoji: string) => {
    setActive(null);
    // show it right away; the next poll brings the real numbers
    setReactions((all) => {
      const list = all[id] ?? [];
      const x = list.find((r) => r.emoji === emoji);
      const next = !x ? [...list, { emoji, n: 1, me: true }] : list.map((r) => (r === x ? { ...r, n: r.n + (r.me ? -1 : 1), me: !r.me } : r)).filter((r) => r.n > 0);
      return { ...all, [id]: next };
    });
    try { await api(`/api/chat/${id}/react`, { body: { emoji } }); } catch (e) { setErr((e as Error).message); }
    poll();
  };

  // messages and staff notes in one line of time; removed messages next to each other become one notice
  const line: Line[] = [];
  for (const x of [...msgs.map((m) => ({ at: m.created_at, m })), ...notes.map((n) => ({ at: n.created_at, n }))].sort((a, b) => Date.parse(a.at) - Date.parse(b.at)) as { at: string; m?: ChatMsg; n?: Note }[]) {
    const prev = line[line.length - 1];
    if (x.m?.removed && prev?.gone?.by === x.m.removed && dayLabel(prev.at) === dayLabel(x.at)) prev.gone.count++;
    else line.push(x.m?.removed ? { at: x.at, key: `m${x.m.id}`, gone: { by: x.m.removed, count: 1 } } : x.m ? { at: x.at, key: `m${x.m.id}`, m: x.m } : { at: x.at, key: `n${x.n!.id}`, n: x.n });
  }

  return (
    <div className="relative flex min-h-0 flex-1 flex-col">
      {/* title bar */}
      <div className="relative flex min-h-[48px] items-center gap-2 border-b border-line px-3.5 py-2">
        <div className="flex-1">{head}</div>
        <span className="flex items-center gap-1.5 whitespace-nowrap text-[13px] text-gray-700">
          <span className="h-2 w-2 rounded-full bg-emerald-400" />
          {state ? `${state.online.toLocaleString()} online` : "…"}
        </span>
        <div className="relative">
          <button type="button" onClick={() => setMenu((v) => !v)} aria-expanded={menu} className="py-2 pl-1 text-[13px] font-medium text-brand-400 hover:underline">
            Rules
          </button>
          {menu && (
            <div className="absolute right-0 top-10 z-20 w-64 rounded-[8px] border border-line bg-pop p-4 shadow-[0_8px_24px_rgba(0,0,0,.4)] text-[13px]" onMouseLeave={() => setMenu(false)}>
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
            className="fd-scroll relative flex min-h-[220px] flex-[1_1_0px] flex-col overflow-y-auto px-3.5 py-3"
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
                onReply={() => reply(who.m)}
                onAction={(a) => moderate(who.m.user_id, a)}
              />
            )}
            {line.map((x, i) => {
              const m = x.m;
              const newDay = !i || dayLabel(line[i - 1].at) !== dayLabel(x.at);
              const joins = (a?: ChatMsg, b?: ChatMsg) => !!a && !!b && a.user_id === b.user_id && dayLabel(a.created_at) === dayLabel(b.created_at) && Math.abs(Date.parse(b.created_at) - Date.parse(a.created_at)) < 5 * 60000;
              return (
                <React.Fragment key={x.key}>
                  {newDay && <DaySplit at={x.at} />}
                  {x.gone && <Notice icon={BIN}>{x.gone.by === "self" ? (x.gone.count > 1 ? `${x.gone.count} messages deleted by the sender` : "Message deleted by the sender") : `${x.gone.count > 1 ? `${x.gone.count} messages` : "Message"} removed by a moderator`}</Notice>}
                  {x.n && <Notice icon={SHIELD}><b className="font-semibold text-gray-800">{x.n.actor}</b> {NOTE[x.n.action] ?? x.n.action} <b className="font-semibold text-gray-800">{x.n.target}</b>, {clock(x.n.created_at)}</Notice>}
                  {m && <Row
                    m={m}
                    first={!joins(line[i - 1]?.m, m)}
                    last={!joins(m, line[i + 1]?.m)}
                    mine={m.user_id === state.me}
                    canPost={state.canPost}
                    canDelete={state.myRole === "owner" || (m.user_id === state.me && state.canDeleteOwn)}
                    staff={state.myRole !== "user"}
                    reactions={reactions[m.id] ?? []}
                    open={active === m.id}
                    onOpen={() => setActive(active === m.id ? null : m.id)}
                    onReact={(e) => react(m.id, e)}
                    onReply={() => reply(m)}
                    onDelete={() => { setActive(null); remove(m.id); }}
                    onName={(e) => {
                      const r = (e.currentTarget as HTMLElement).getBoundingClientRect();
                      const host = box.current?.getBoundingClientRect();
                      setWho({ m, x: r.left - (host?.left ?? 0), y: r.bottom - (host?.top ?? 0) + (box.current?.scrollTop ?? 0) });
                    }}
                    meName={meName}
                  />}
                </React.Fragment>
              );
            })}
          </div>

          {unseen > 0 && (
            <button type="button" onClick={toBottom} className="fd-btn absolute bottom-[72px] left-1/2 -translate-x-1/2 !rounded-full px-4 py-1.5 text-[13px]">
              {unseen} new message{unseen === 1 ? "" : "s"}
            </button>
          )}

          {/* message box */}
          <div className="border-t border-line">
            {err && <p role="alert" className="px-3.5 pt-2 text-red-300">{err}</p>}
            {!state.canPost ? (
              <p className="flex items-start gap-2.5 px-3.5 py-3 text-gray-700">
                <Ico d={SHIELD} className="mt-0.5 h-4 w-4 shrink-0 text-[#FFC76B]" />
                <span>{state.reason || "You can't post right now."} {!banned && <button type="button" onClick={openSupport} className="font-semibold text-brand-400 hover:underline">Ask Support</button>}</span>
              </p>
            ) : (
              <form onSubmit={send} className="relative p-2.5">
                {replyTo && (
                  <div className="mb-2 flex items-center gap-2 border-l-[3px] border-mint-note pl-2.5 text-[13px]">
                    <p className="min-w-0 flex-1"><b>Reply to {replyTo.name}</b><span className="block truncate text-gray-600">{plain(replyTo.body)}</span></p>
                    <button type="button" onClick={() => setReplyTo(null)} aria-label="Cancel reply" className="p-1.5 text-gray-600 hover:text-ink"><Ico d="M6 6l12 12M18 6L6 18" /></button>
                  </div>
                )}
                <div className="flex items-center gap-2">
                  <div className={composer}>
                    <input ref={input} value={text} onChange={(e) => setText(e.target.value)} maxLength={300} aria-label="Message" placeholder="Message" className={composerInput} />
                    <button type="button" onClick={() => setEmoji((v) => !v)} aria-label="Emoji" aria-expanded={emoji} className="h-[38px] px-3 text-gray-600 hover:text-mint"><Ico d={SMILE} className="h-[21px] w-[21px]" /></button>
                  </div>
                  <SendButton disabled={busy || !text.trim()} />
                </div>
                {emoji && (
                  <div className="absolute bottom-[60px] right-2.5 z-20 grid w-[236px] grid-cols-6 rounded-[12px] border border-line bg-pop p-1.5 shadow-[0_8px_24px_rgba(0,0,0,.4)]">
                    <button
                      type="button"
                      disabled={!state.canFly}
                      aria-label={state.canFly ? "FlyDollar emoji" : `FlyDollar emoji, unlocks at ${FLY_UNLOCK.toLocaleString()} points`}
                      onClick={() => { setText((t) => t + FLY); input.current?.focus(); }}
                      className="relative p-1.5 text-[20px] leading-none hover:bg-gray-100 disabled:cursor-not-allowed"
                    >
                      <FlyEmoji className={state.canFly ? "" : "opacity-40"} />
                      {!state.canFly && (
                        <svg viewBox="0 0 24 24" aria-hidden className="absolute bottom-0.5 right-0.5 h-3.5 w-3.5 text-mint" fill="currentColor"><path d="M6 10V8a6 6 0 0 1 12 0v2h1v11H5V10zm3 0h6V8a3 3 0 0 0-6 0z" /></svg>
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

const SMILE = "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM8.5 14.5c.8 1.2 2 2 3.5 2s2.7-.8 3.5-2M9 9.5v.01M15 9.5v.01";
const Ico = ({ d, className = "h-4 w-4" }: { d: string; className?: string }) => (
  <svg viewBox="0 0 24 24" aria-hidden className={className} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d={d} /></svg>
);
const plain = (body: string) => body.replaceAll(FLY, "FlyDollar");

/** One message. Messages sent shortly after each other by one person are shown as a group with one name and picture. */
type Line = { at: string; key: string; m?: ChatMsg; n?: Note; gone?: { by: "staff" | "self"; count: number } };
const NOTE: Record<string, string> = { mute: "muted", unmute: "unmuted", mod: "made a moderator:", unmod: "removed as moderator:" };
const SHIELD = "M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z";
const BIN = "M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13";

/** Quiet line between the messages: something was removed, or (staff only) what a moderator did. */
const Notice = ({ icon, children }: { icon: string; children: React.ReactNode }) => (
  <p className="my-2 flex max-w-full items-center gap-1.5 self-center text-[12px] text-gray-500"><Ico d={icon} className="h-3.5 w-3.5 shrink-0" /><span className="min-w-0 break-words">{children}</span></p>
);

function Row({
  m, first, last, mine, canPost, canDelete, staff, reactions, open, onOpen, onReact, onReply, onDelete, onName, meName,
}: {
  m: ChatMsg; first: boolean; last: boolean; mine: boolean; canPost: boolean; canDelete: boolean; staff: boolean;
  reactions: Reactions[number]; open: boolean; onOpen: () => void; onReact: (emoji: string) => void; onReply: () => void; onDelete: () => void;
  onName: (e: React.MouseEvent) => void; meName?: string;
}) {
  const pingsMe = !!meName && !mine && (m.body.toLowerCase().includes(`@${meName.toLowerCase()}`) || m.reply?.name === meName);
  const owner = m.chatRole === "owner";
  const small = "rounded-[3px] px-1 text-[11px] font-semibold leading-[16px]";
  const actions = canPost || canDelete;
  const [sure, setSure] = useState(false); // "Delete" was pressed once
  useEffect(() => { if (!open) setSure(false); }, [open]);
  return (
    <div className={`group flex max-w-[92%] gap-2 md:max-w-[min(92%,560px)] ${mine ? "flex-row-reverse self-end" : "self-start"} ${first ? "mt-3" : "mt-0.5"}`}>
      {!mine && <span className="w-8 shrink-0 self-end">{last && <Avatar id={m.user_id} name={m.name} staff={owner} />}</span>}
      <div className={`flex min-w-0 flex-col ${mine ? "items-end" : "items-start"}`}>
        {first && !mine && (
          <p className="mb-0.5 flex max-w-full items-center gap-1.5 pl-1 text-[13px]">
            <button type="button" onClick={onName} title="Options" className="min-w-0 truncate font-bold hover:underline" style={{ color: owner ? "#FF8A96" : personColor(m.user_id) }}>{m.name}</button>
            <Flag code={m.country} className="h-[11px] w-4 shrink-0" />
            {owner ? <span className={`${small} bg-brand-600 text-white`}>Owner</span>
              : m.chatRole === "mod" ? <span className={`${small} bg-mint-note text-mint-ink`}>Mod</span>
              : <span className="whitespace-nowrap text-[12px] text-gray-500" title={`Level ${m.level}`}>Lv {m.level}</span>}
            {staff && m.muted && <span className="text-[12px] text-gray-500">muted</span>}
          </p>
        )}
        <div className={`flex max-w-full items-center gap-1 ${mine ? "flex-row-reverse" : ""}`}>
          <div title={new Date(m.created_at).toLocaleString()} onClick={actions ? onOpen : undefined} className={`min-w-0 ${bubble(mine, last)} ${actions ? "cursor-pointer" : ""} ${pingsMe ? "ring-1 ring-mint-note" : m.chatRole !== "user" && !mine ? "ring-1 ring-mint-note/40" : ""}`}>
            {m.reply && (
              <span className="mb-1 mt-0.5 block border-l-2 border-mint-note pl-2 text-[13px] leading-snug">
                <b>{m.reply.name}</b>
                <span className="line-clamp-2 break-words text-gray-700">{plain(m.reply.body)}</span>
              </span>
            )}
            <span className="block break-words">{highlight(m.body)}</span>
          </div>
          {actions && (
            <button type="button" onClick={onOpen} aria-expanded={open} aria-label={`React or reply to ${mine ? "your message" : m.name}`} className={`shrink-0 rounded-full p-1 text-gray-500 hover:text-mint focus:opacity-100 ${open ? "" : "opacity-0 group-hover:opacity-100"}`}>
              <Ico d={SMILE} className="h-[18px] w-[18px]" />
            </button>
          )}
        </div>
        {reactions.length > 0 && (
          <div className={`relative z-[1] -mt-1 flex flex-wrap gap-1 px-1.5 ${mine ? "justify-end" : ""}`}>
            {reactions.map((r) => (
              <button key={r.emoji} type="button" disabled={!canPost} aria-pressed={r.me} aria-label={`${r.emoji} ${r.n}`} onClick={() => onReact(r.emoji)} className={`flex items-center gap-1 rounded-full border px-1.5 text-[12px] leading-[20px] ${r.me ? "border-mint-note bg-[#1B777C]" : "border-gray-300 bg-pop hover:border-field"}`}>
                <span>{r.emoji}</span><b>{r.n}</b>
              </button>
            ))}
          </div>
        )}
        {open && (
          <div className="my-1 flex max-w-full flex-wrap items-center rounded-[18px] border border-line bg-pop px-1.5 py-0.5">
            {canPost && REACTIONS.map((e) => <button key={e} type="button" aria-label={`React with ${e}`} onClick={() => onReact(e)} className="rounded-full p-1.5 text-[18px] leading-none transition-transform hover:scale-125">{e}</button>)}
            {canPost && <button type="button" onClick={onReply} className="px-2 py-1 text-[13px] font-semibold text-brand-400 hover:underline">Reply</button>}
            {canDelete && (sure ? (
              <span className="flex items-center text-[13px]">
                <span className="pl-2 text-gray-700">Delete for everyone?</span>
                <button type="button" onClick={onDelete} className="px-2 py-1.5 font-semibold text-[#FF8A96] hover:underline">Yes</button>
                <button type="button" onClick={() => setSure(false)} className="px-2 py-1.5 font-semibold text-gray-800 hover:underline">No</button>
              </span>
            ) : <button type="button" onClick={() => setSure(true)} className="px-2 py-1.5 text-[13px] font-semibold text-[#FF8A96] hover:underline">Delete</button>)}
          </div>
        )}
        {last && <time dateTime={m.created_at} className="mt-0.5 px-1 text-[11px] text-gray-500">{clock(m.created_at)}</time>}
      </div>
    </div>
  );
}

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
          <circle cx="54" cy="54" r={R} fill="none" stroke="#17525A" strokeWidth="8" />
          <circle cx="54" cy="54" r={R} fill="none" stroke="#FF5468" strokeWidth="8" strokeDasharray={C} strokeDashoffset={C * (1 - pct)} />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <svg viewBox="0 0 24 24" className="h-6 w-6 text-mint" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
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
        className="absolute z-30 w-40 overflow-hidden rounded-[8px] border border-line bg-pop py-1 text-[14px] shadow-[0_8px_24px_rgba(0,0,0,.4)]"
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
          <button type="button" className={`${item} text-mint`} onClick={() => onAction("mod")}>Make MOD</button>
        ))}
      </div>
    </>
  );
}
