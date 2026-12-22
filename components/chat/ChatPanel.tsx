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
      ? "h-full rounded-none border-0 border-l"
      : "h-[calc(100dvh-230px)] min-h-[440px] rounded-[6px] border sm:h-[70vh]";

  return (
    <div className={`fd-shout relative flex flex-col overflow-hidden border-[#3a4650] bg-[#10161b] shadow-[0_4px_18px_rgba(0,0,0,.5)] ${frame}`}>
      {/* glossy title bar, 2011 style */}
      <div className="fd-shout-bar relative flex items-center gap-2 px-3 py-2">
        <span className="text-[15px] leading-none drop-shadow-[0_1px_0_rgba(0,0,0,.6)]">💬</span>
        <p className="min-w-0 flex-1 truncate text-[13px] font-bold tracking-wide text-white [text-shadow:0_1px_0_rgba(0,0,0,.55)]">
          FlyDollar Shoutbox
        </p>
        <span className="fd-shout-pill flex items-center gap-1.5 px-2 py-0.5 text-[11px] font-bold text-white">
          <span className="h-[7px] w-[7px] rounded-full bg-[#5be35b] shadow-[0_0_4px_#5be35b,inset_0_-1px_1px_rgba(0,0,0,.4)]" />
          {state ? `${state.online.toLocaleString()} online` : "…"}
        </span>
        <div className="relative">
          <button type="button" onClick={() => setMenu((v) => !v)} aria-label="Chat menu" className="fd-shout-btn-s px-1.5 py-0.5 text-[11px] font-bold text-white">
            ▾
          </button>
          {menu && (
            <div className="absolute right-0 top-7 z-20 w-60 rounded-[4px] border border-[#3a4650] bg-[#161e24] p-2.5 text-[12px] shadow-[0_6px_20px_rgba(0,0,0,.6)]" onMouseLeave={() => setMenu(false)}>
              <p className="font-bold text-ink">Shoutbox rules</p>
              <ol className="mt-1 list-decimal space-y-0.5 pl-4 text-gray-500">
                <li>Be nice to each other.</li>
                <li>No spam, referral links or begging.</li>
                <li>Never share passwords or personal info.</li>
                <li>Staff will never ask for your password.</li>
              </ol>
              {onClose && (
                <button type="button" onClick={onClose} className="fd-shout-btn-s mt-2.5 w-full py-1 text-[11px] font-bold text-white">
                  Hide shoutbox
                </button>
              )}
            </div>
          )}
        </div>
      </div>

      {!state ? (
        <div className="flex-1 p-3 text-[12px] text-gray-500" style={{ fontFamily: "Verdana, Tahoma, sans-serif" }}>Loading shoutbox…</div>
      ) : !state.unlocked ? (
        <Locked earned={state.earned} unlockAt={state.unlockAt} compact={variant === "dock"} />
      ) : (
        <>
          {/* messages: one line each, striped rows */}
          <div
            ref={box}
            onScroll={(e) => {
              const el = e.currentTarget;
              stick.current = el.scrollHeight - el.scrollTop - el.clientHeight < 60;
              if (stick.current) setUnseen(0);
            }}
            className="fd-scroll relative flex-1 overflow-y-auto border-y border-black/60 bg-[#0c1115] shadow-[inset_0_2px_6px_rgba(0,0,0,.6)]"
            style={{ fontFamily: "Verdana, Tahoma, Geneva, sans-serif" }}
          >
            {msgs.length === 0 && <p className="p-4 text-center text-[12px] text-gray-500">Nobody has shouted yet. Be the first!</p>}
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
            {msgs.map((m, i) => (
              <Row
                key={m.id}
                m={m}
                odd={i % 2 === 1}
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
            <button type="button" onClick={toBottom} className="fd-shout-btn absolute bottom-[64px] left-1/2 -translate-x-1/2 px-3 py-1 text-[11px] font-bold text-white">
              ▼ {unseen} new
            </button>
          )}

          {/* sunken input + glossy Send button */}
          <div className="bg-gradient-to-b from-[#1a2329] to-[#141b20] p-2.5" style={{ fontFamily: "Verdana, Tahoma, sans-serif" }}>
            {err && <p className="mb-1.5 text-[11px] font-bold text-[#ff7a6e]">⚠ {err}</p>}
            {!state.canPost ? (
              <p className="rounded-[3px] border border-[#3a4650] bg-black/30 px-2.5 py-2 text-center text-[12px] text-gray-500">{state.reason || "You can't shout right now."}</p>
            ) : (
              <form onSubmit={send} className="relative flex items-stretch gap-1.5">
                <input
                  ref={input}
                  value={text}
                  onChange={(e) => setText(e.target.value)}
                  maxLength={300}
                  placeholder="Type your shout here…"
                  className="min-w-0 flex-1 rounded-[3px] border border-[#05080a] bg-[#e9eef0] px-2 py-1.5 text-[12px] text-[#1b2328] shadow-[inset_0_2px_3px_rgba(0,0,0,.35)] outline-none placeholder:text-[#7c8a91] focus:border-[#2bb3ba] focus:shadow-[inset_0_2px_3px_rgba(0,0,0,.35),0_0_0_2px_rgba(43,179,186,.35)]"
                />
                <button type="button" onClick={() => setEmoji((v) => !v)} aria-label="Smileys" className="fd-shout-btn-s px-2 text-[15px] leading-none">
                  ☺
                </button>
                <button disabled={busy || !text.trim()} className="fd-shout-btn px-3.5 text-[12px] font-bold text-white disabled:opacity-50">
                  Send
                </button>
                {emoji && (
                  <div className="absolute bottom-[38px] right-0 z-20 grid w-[248px] grid-cols-8 gap-px rounded-[4px] border border-[#3a4650] bg-[#161e24] p-1.5 shadow-[0_6px_20px_rgba(0,0,0,.6)]">
                    {EMOJI.map((e) => (
                      <button key={e} type="button" onClick={() => { setText((t) => t + e); input.current?.focus(); }} className="rounded-[3px] p-1 text-lg hover:bg-[#2bb3ba]/25">
                        {e}
                      </button>
                    ))}
                  </div>
                )}
              </form>
            )}
            <p className="mt-1 flex justify-between text-[10px] text-gray-500">
              <span>Click a name for options</span>
              <span>{300 - text.length} chars left</span>
            </p>
          </div>
        </>
      )}
    </div>
  );
}

function Row({
  m, odd, mine, canDelete, staff, onDelete, onName, meName,
}: { m: ChatMsg; odd: boolean; mine: boolean; canDelete: boolean; staff: boolean; onDelete: () => void; onName: (e: React.MouseEvent) => void; meName?: string }) {
  const time = new Date(m.created_at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", hour12: false });
  const pingsMe = !!meName && !mine && m.body.toLowerCase().includes(`@${meName.toLowerCase()}`);
  const admin = m.chatRole === "owner";
  return (
    <div
      className={`group relative border-b border-black/40 px-2.5 py-[5px] text-[12px] leading-[1.45] ${
        pingsMe ? "bg-[#3b3313]" : odd ? "bg-white/[0.035]" : "bg-transparent"
      } hover:bg-[#2bb3ba]/[0.08]`}
    >
      <span className="mr-1.5 text-[10px] text-gray-400" title={new Date(m.created_at).toLocaleString()}>[{time}]</span>
      <Flag code={m.country} className="mr-1 h-[11px] w-4 align-[-1px]" />
      <button type="button" onClick={onName} title="Options" className={`font-bold hover:underline ${admin ? "text-[#ff6b5e]" : mine ? "text-[#ffd36b]" : nameColor(m.user_id)}`}>
        {m.name}
      </button>
      {admin ? (
        <span className="ml-1 rounded-[2px] bg-gradient-to-b from-[#ff6b5e] to-[#c8322a] px-1 py-px text-[9px] font-bold uppercase text-white shadow-[inset_0_1px_0_rgba(255,255,255,.35)]">Owner</span>
      ) : m.chatRole === "mod" ? (
        <span className="ml-1 rounded-[2px] bg-gradient-to-b from-[#5fdc6b] to-[#24923a] px-1 py-px text-[9px] font-bold uppercase text-white shadow-[inset_0_1px_0_rgba(255,255,255,.35)]">Mod</span>
      ) : (
        <span className="ml-1 text-[10px] font-bold text-gray-500" title={`Level ${m.level}`}>Lv.{m.level}</span>
      )}
      {staff && m.muted && <span className="ml-1 text-[9px] font-bold uppercase text-gray-500">(muted)</span>}
      <span className="text-gray-400">: </span>
      <span className="break-words text-gray-800">{highlight(m.body)}</span>
      {canDelete && (
        <button type="button" onClick={onDelete} className="ml-1.5 text-[10px] font-bold text-[#ff6b5e] opacity-0 hover:underline group-hover:opacity-100">
          [x]
        </button>
      )}
    </div>
  );
}

const NAME_COLORS = ["text-[#6fc3ff]", "text-[#8ee07a]", "text-[#d59bff]", "text-[#ffb36b]", "text-[#5fe0d2]", "text-[#ff9ec4]", "text-[#c6d36b]"];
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
          <circle cx="54" cy="54" r={R} fill="none" stroke="rgba(255,255,255,.08)" strokeWidth="8" />
          <circle cx="54" cy="54" r={R} fill="none" stroke="#2bb3ba" strokeWidth="8" strokeLinecap="round" strokeDasharray={C} strokeDashoffset={C * (1 - pct)} style={{ filter: "drop-shadow(0 0 6px rgba(43,179,186,.55))" }} />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <svg viewBox="0 0 24 24" className="h-7 w-7 text-brand-400" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            <rect x="4.5" y="10.5" width="15" height="10" rx="2.5" /><path d="M8 10.5V7.5a4 4 0 0 1 8 0v3" />
          </svg>
          <span className="mt-0.5 text-[11px] font-bold text-ink">{Math.round(pct * 100)}%</span>
        </div>
      </div>
      <p className="mt-4 text-lg font-extrabold text-ink">Chat unlocks at {unlockAt.toLocaleString()} points</p>
      <p className="mt-1 text-sm text-gray-400">
        <b className="text-brand-300">{left.toLocaleString()} pts</b> to go. Points from surveys and offers count.
      </p>
      <Link href="/home" className="fd-btn mt-5 inline-flex items-center gap-2 rounded-lg px-5 py-2.5 text-sm font-bold">
        Start earning →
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
  const item = "block w-full px-3 py-1.5 text-left hover:bg-[#2bb3ba]/20";
  return (
    <>
      <div className="fixed inset-0 z-20" onClick={onClose} />
      <div
        className="absolute z-30 w-44 overflow-hidden rounded-[4px] border border-[#3a4650] bg-[#161e24] py-1 text-[12px] text-ink shadow-[0_6px_20px_rgba(0,0,0,.6)]"
        style={{ left: Math.max(4, Math.min(x, 150)), top: y + 2, fontFamily: "Verdana, Tahoma, sans-serif" }}
      >
        <p className="truncate border-b border-white/10 px-3 pb-1 text-[11px] font-bold text-gray-500">{m.name}</p>
        <button type="button" className={item} onClick={onReply}>↩ Reply</button>
        {canMute && (m.muted ? (
          <button type="button" className={item} onClick={() => onAction("unmute")}>🔊 Unmute</button>
        ) : (
          <button type="button" className={item} onClick={() => onAction("mute")}>🔇 Mute</button>
        ))}
        {canMod && (m.chatRole === "mod" ? (
          <button type="button" className={item} onClick={() => onAction("unmod")}>✖ Remove MOD</button>
        ) : (
          <button type="button" className={`${item} text-[#7be07f]`} onClick={() => onAction("mod")}>★ Make MOD</button>
        ))}
      </div>
    </>
  );
}
