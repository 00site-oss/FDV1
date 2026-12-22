"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { api } from "@/lib/client";
import Flag from "@/components/Flag";
import { useAuth } from "@/components/providers/AuthProvider";

export type ChatMsg = {
  id: number; body: string; created_at: string; user_id: number; role: string; name: string; country: string; level: number;
};
type ChatRes = {
  unlocked: boolean; canPost: boolean; earned: number; reason: string; unlockAt: number; isAdmin: boolean;
  me: number; online: number; messages: ChatMsg[]; removed?: number[];
};
type ChatState = Omit<ChatRes, "messages" | "removed">;

const GROUP_GAP_MS = 5 * 60 * 1000;
const EMOJI = ["😀", "😂", "🥲", "😍", "😎", "🤔", "😅", "😭", "😡", "🥳", "👍", "👎", "👏", "🙏", "💪", "🔥", "💯", "🎉", "💰", "💸", "🪙", "🤑", "✅", "❌", "⏳", "👀", "❤️", "💙", "🚀", "⭐"];
const AVATAR_BG = ["#b8323f", "#2a8f96", "#7a4fd1", "#c27a1a", "#2f7d4f", "#3566c4", "#a2407f", "#5b6b78"];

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

  const mention = (name: string) => {
    setText((t) => (t.endsWith(" ") || !t ? t : t + " ") + `@${name} `);
    input.current?.focus();
  };

  const frame =
    variant === "dock"
      ? "h-full rounded-none border-0 border-l"
      : "h-[calc(100dvh-230px)] min-h-[440px] rounded-2xl border sm:h-[70vh]";

  return (
    <div className={`relative flex flex-col overflow-hidden border-white/10 bg-[#0f151a]/85 shadow-[0_10px_40px_rgba(0,0,0,.35)] backdrop-blur-md ${frame}`}>
      {/* header */}
      <div className="flex items-center gap-3 border-b border-white/10 px-4 py-3">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#e5384a]/80 to-[#2bb3ba]/80 shadow-[0_2px_10px_rgba(0,0,0,.35)]">
          <svg viewBox="0 0 24 24" className="h-5 w-5 text-white" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M4 5h16v11H9l-5 4z" /><path d="M8 9.5h8M8 12.5h5" />
          </svg>
        </span>
        <div className="min-w-0 flex-1 leading-tight">
          <p className="truncate font-extrabold text-ink">Community chat</p>
          <p className="flex items-center gap-1.5 text-xs text-gray-400">
            <span className="h-2 w-2 rounded-full bg-emerald-400 shadow-[0_0_6px_#34d399]" />
            {state ? `${state.online.toLocaleString()} online` : "Connecting…"}
          </p>
        </div>
        <div className="relative">
          <button
            type="button"
            onClick={() => setMenu((v) => !v)}
            aria-label="Chat menu"
            className="rounded-lg p-2 text-gray-400 hover:bg-white/10 hover:text-ink"
          >
            <svg viewBox="0 0 24 24" className="h-5 w-5" fill="currentColor"><circle cx="5" cy="12" r="1.8" /><circle cx="12" cy="12" r="1.8" /><circle cx="19" cy="12" r="1.8" /></svg>
          </button>
          {menu && (
            <div className="absolute right-0 top-11 z-20 w-64 rounded-xl border border-white/10 bg-[#141b21] p-3 text-sm shadow-2xl" onMouseLeave={() => setMenu(false)}>
              <p className="font-bold text-ink">Chat rules</p>
              <ul className="mt-1.5 list-disc space-y-1 pl-4 text-xs text-gray-400">
                <li>Be friendly and respectful.</li>
                <li>No spam, referral links or begging.</li>
                <li>Never share passwords or personal details.</li>
                <li>Staff will never ask for your password.</li>
              </ul>
              {onClose && (
                <button type="button" onClick={onClose} className="mt-3 w-full rounded-lg border border-white/10 py-1.5 text-xs font-semibold text-gray-600 hover:bg-white/10">
                  Hide chat panel
                </button>
              )}
            </div>
          )}
        </div>
      </div>

      {!state ? (
        <div className="flex-1 space-y-4 p-4">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="flex animate-pulse gap-3">
              <div className="h-9 w-9 rounded-lg bg-white/10" />
              <div className="flex-1 space-y-2"><div className="h-3 w-24 rounded bg-white/10" /><div className="h-3 w-40 rounded bg-white/[0.06]" /></div>
            </div>
          ))}
        </div>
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
            className="fd-scroll flex-1 overflow-y-auto px-3 py-3"
          >
            {msgs.length === 0 && (
              <div className="flex h-full flex-col items-center justify-center text-center text-sm text-gray-500">
                <span className="text-3xl">👋</span>
                <p className="mt-2">No messages yet. Say hi!</p>
              </div>
            )}
            {msgs.map((m, i) => {
              const prev = msgs[i - 1];
              const grouped = !!prev && prev.user_id === m.user_id && +new Date(m.created_at) - +new Date(prev.created_at) < GROUP_GAP_MS;
              return (
                <Row
                  key={m.id}
                  m={m}
                  grouped={grouped}
                  mine={m.user_id === state.me}
                  canDelete={state.isAdmin}
                  onDelete={() => remove(m.id)}
                  onName={() => mention(m.name)}
                  meName={meName}
                />
              );
            })}
          </div>

          {unseen > 0 && (
            <button
              type="button"
              onClick={toBottom}
              className="absolute bottom-[78px] left-1/2 -translate-x-1/2 rounded-full bg-brand-600 px-3 py-1 text-xs font-bold text-white shadow-lg hover:bg-brand-500"
            >
              {unseen} new message{unseen === 1 ? "" : "s"} ↓
            </button>
          )}

          {/* composer */}
          <div className="border-t border-white/10 p-3">
            {err && <p className="mb-2 text-xs text-red-400">{err}</p>}
            {!state.canPost ? (
              <p className="rounded-xl border border-white/10 bg-black/20 px-3 py-2.5 text-center text-sm text-gray-400">{state.reason || "You can't post right now."}</p>
            ) : (
              <form onSubmit={send} className="relative flex items-center gap-2 rounded-xl border border-white/10 bg-black/25 py-1.5 pl-3.5 pr-1.5 focus-within:border-brand-500/70">
                <input
                  ref={input}
                  value={text}
                  onChange={(e) => setText(e.target.value)}
                  maxLength={300}
                  placeholder="Write a message…"
                  className="min-w-0 flex-1 bg-transparent py-1.5 text-sm text-ink outline-none placeholder:text-gray-500"
                />
                <button type="button" onClick={() => setEmoji((v) => !v)} aria-label="Emoji" className="rounded-lg p-1.5 text-gray-400 hover:bg-white/10 hover:text-ink">
                  <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"><circle cx="12" cy="12" r="9" /><path d="M8.5 14.5a4.5 4.5 0 0 0 7 0" /><circle cx="9" cy="10" r=".6" fill="currentColor" /><circle cx="15" cy="10" r=".6" fill="currentColor" /></svg>
                </button>
                <button
                  disabled={busy || !text.trim()}
                  aria-label="Send"
                  className="flex h-9 w-9 items-center justify-center rounded-lg bg-brand-600 text-white shadow-[0_2px_10px_rgba(43,179,186,.35)] transition hover:bg-brand-500 disabled:opacity-40"
                >
                  <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="M4 12l16-8-6 16-2.5-6.5z" /></svg>
                </button>
                {emoji && (
                  <div className="absolute bottom-[52px] right-0 z-20 grid w-[264px] grid-cols-8 gap-0.5 rounded-xl border border-white/10 bg-[#141b21] p-2 shadow-2xl">
                    {EMOJI.map((e) => (
                      <button
                        key={e}
                        type="button"
                        onClick={() => { setText((t) => t + e); input.current?.focus(); }}
                        className="rounded-md p-1 text-xl hover:bg-white/10"
                      >
                        {e}
                      </button>
                    ))}
                  </div>
                )}
              </form>
            )}
            <p className="mt-1.5 px-1 text-right text-[10px] text-gray-400">{text.length}/300</p>
          </div>
        </>
      )}
    </div>
  );
}

function Row({
  m, grouped, mine, canDelete, onDelete, onName, meName,
}: { m: ChatMsg; grouped: boolean; mine: boolean; canDelete: boolean; onDelete: () => void; onName: () => void; meName?: string }) {
  const time = new Date(m.created_at).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
  const pingsMe = !!meName && !mine && m.body.toLowerCase().includes(`@${meName.toLowerCase()}`);
  return (
    <div className={`group relative flex gap-3 rounded-lg px-1.5 ${grouped ? "py-0.5" : "mt-2.5 pt-1.5 pb-0.5 first:mt-0"} ${pingsMe ? "bg-brand-500/10" : "hover:bg-white/[0.03]"}`}>
      <div className="w-9 shrink-0">{!grouped && <Avatar m={m} />}</div>
      <div className="min-w-0 flex-1">
        {!grouped && (
          <div className="flex min-w-0 items-center gap-1.5">
            <button type="button" onClick={onName} className={`truncate text-sm font-bold hover:underline ${m.role === "admin" ? "text-[#ff6b5e]" : "text-ink"}`} title="Mention">
              {m.name}
            </button>
            <Flag code={m.country} />
            {m.role === "admin" ? (
              <span className="rounded-[5px] border border-[#ff6b5e]/50 bg-[#ff6b5e]/10 px-1.5 py-px text-[10px] font-bold uppercase tracking-wide text-[#ff8a7f]">Admin</span>
            ) : (
              <span title={`Level ${m.level}`} className="rounded-[5px] border border-white/10 bg-white/[0.06] px-1.5 py-px text-[10px] font-bold text-gray-600">
                {m.level}
              </span>
            )}
            <span className="ml-auto shrink-0 text-[10px] text-gray-400 opacity-0 transition group-hover:opacity-100">{time}</span>
          </div>
        )}
        <p className="whitespace-pre-wrap break-words text-[14px] leading-snug text-gray-800" title={grouped ? time : undefined}>
          {highlight(m.body)}
        </p>
      </div>
      {canDelete && (
        <button
          type="button"
          onClick={onDelete}
          aria-label="Delete message"
          className="absolute right-1 top-1 rounded-md bg-[#141b21] p-1 text-red-400 opacity-0 shadow transition hover:bg-red-500/15 group-hover:opacity-100"
        >
          <svg viewBox="0 0 24 24" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M5 7h14M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3" /></svg>
        </button>
      )}
    </div>
  );
}

function Avatar({ m }: { m: ChatMsg }) {
  const bg = m.role === "admin" ? "linear-gradient(135deg,#e5384a,#ff8a5c)" : AVATAR_BG[m.user_id % AVATAR_BG.length];
  return (
    <span className="flex h-9 w-9 items-center justify-center rounded-lg text-sm font-extrabold text-white shadow-[inset_0_-2px_0_rgba(0,0,0,.2)]" style={{ background: bg }}>
      {m.name.trim().charAt(0).toUpperCase() || "?"}
    </span>
  );
}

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
