"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import AppShell from "@/components/AppShell";
import { api } from "@/lib/client";

type Msg = { id: number; body: string; created_at: string; user_id: number; role: string; name: string };
type Res = {
  unlocked: boolean; canPost: boolean; earned: number; reason: string; unlockAt: number; isAdmin: boolean;
  messages: Msg[]; removed?: number[];
};

export default function ChatPage() {
  const [state, setState] = useState<Omit<Res, "messages" | "removed"> | null>(null);
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [text, setText] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const last = useRef(0);
  const box = useRef<HTMLDivElement>(null);
  const stick = useRef(true);

  const poll = useCallback(async () => {
    try {
      const r = await api<Res>(`/api/chat?after=${last.current}`);
      const { messages, removed, ...s } = r;
      setState(s);
      if (messages.length || removed?.length) {
        setMsgs((old) => {
          const gone = new Set(removed ?? []);
          const merged = [...old.filter((m) => !gone.has(m.id)), ...messages.filter((m) => !old.some((o) => o.id === m.id))];
          return merged.slice(-200);
        });
        if (messages.length) last.current = messages[messages.length - 1].id;
      }
    } catch {
      /* try again next tick */
    }
  }, []);

  useEffect(() => {
    poll();
    const t = setInterval(poll, 3000);
    return () => clearInterval(t);
  }, [poll]);

  useEffect(() => {
    const el = box.current;
    if (el && stick.current) el.scrollTop = el.scrollHeight;
  }, [msgs]);

  const send = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!text.trim()) return;
    setBusy(true);
    setErr("");
    try {
      await api("/api/chat", { body: { body: text } });
      setText("");
      stick.current = true;
      await poll();
    } catch (e2) {
      setErr((e2 as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const remove = async (id: number) => {
    if (!confirm("Delete this message for everyone?")) return;
    await api(`/api/chat/${id}`, { method: "DELETE" }).catch(() => {});
    setMsgs((m) => m.filter((x) => x.id !== id));
  };

  if (!state) return <AppShell anyRole title="Chat"><p className="text-sm text-gray-500">Loading…</p></AppShell>;

  if (!state.unlocked) {
    return (
      <AppShell anyRole title="Chat">
        <LockedChat earned={state.earned} unlockAt={state.unlockAt} />
      </AppShell>
    );
  }

  return (
    <AppShell anyRole title="Chat" subtitle="Be friendly. No spam, referral links or personal details.">
      <div className="flex h-[65vh] min-h-[420px] flex-col overflow-hidden rounded-md border border-white/10 bg-surface shadow-sm">
        <div
          ref={box}
          onScroll={(e) => {
            const el = e.currentTarget;
            stick.current = el.scrollHeight - el.scrollTop - el.clientHeight < 60;
          }}
          className="flex-1 space-y-2 overflow-y-auto bg-white/[0.03] p-4"
        >
          {msgs.length === 0 && <p className="py-10 text-center text-sm text-gray-500">No messages yet. Say hi!</p>}
          {msgs.map((m) => (
            <div key={m.id} className="group flex items-start gap-2">
              <span className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-bold text-white ${m.role === "admin" ? "bg-[#e2453b]" : "bg-brand-500"}`}>
                {m.name.slice(0, 1).toUpperCase()}
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex items-baseline gap-2 text-xs">
                  <span className="font-bold text-brand-300">{m.name}</span>
                  {m.role === "admin" && <span className="rounded bg-[#e2453b] px-1.5 text-[10px] font-bold uppercase text-white">Admin</span>}
                  <span className="text-gray-400">{new Date(m.created_at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}</span>
                  {state.isAdmin && (
                    <button onClick={() => remove(m.id)} className="ml-auto text-red-400 opacity-0 transition hover:underline group-hover:opacity-100">Delete</button>
                  )}
                </div>
                <p className="break-words text-[15px] text-ink">{m.body}</p>
              </div>
            </div>
          ))}
        </div>
        <form onSubmit={send} className="border-t border-gray-200 bg-surface p-3">
          {err && <p className="mb-2 text-sm text-red-400">{err}</p>}
          {state.canPost ? (
            <div className="flex gap-2">
              <input
                value={text}
                onChange={(e) => setText(e.target.value)}
                maxLength={300}
                placeholder="Write a message…"
                className="flex-1 rounded-md border border-gray-300 px-3 py-2.5 text-[15px] outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-100"
              />
              <button disabled={busy || !text.trim()} className="rounded-md bg-brand-600 px-5 font-bold text-white transition hover:bg-brand-700 disabled:opacity-50">Send</button>
            </div>
          ) : (
            <p className="text-sm text-gray-600">{state.reason}</p>
          )}
        </form>
      </div>
    </AppShell>
  );
}

function LockedChat({ earned, unlockAt }: { earned: number; unlockAt: number }) {
  const have = Math.max(0, Math.floor(earned));
  const pct = Math.min(1, have / unlockAt);
  const left = Math.max(0, unlockAt - have);
  const R = 52;
  const C = 2 * Math.PI * R;
  const perks = [
    "Talk with other members in real time",
    "Ask which offers and surveys are worth it",
    "Share tips and cash-out experiences",
  ];
  return (
    <div className="mx-auto max-w-lg overflow-hidden rounded-xl border border-white/10 bg-white/[0.04] shadow-[0_10px_40px_rgba(0,0,0,.35)] backdrop-blur-md">
      <div className="relative px-6 pb-6 pt-8 text-center">
        <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 h-40 bg-[radial-gradient(60%_100%_at_50%_0%,rgba(43,179,186,.18),transparent)]" />
        <div className="relative mx-auto h-[132px] w-[132px]">
          <svg viewBox="0 0 120 120" className="h-full w-full -rotate-90">
            <defs>
              <linearGradient id="lockRing" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0" stopColor="#2bb3ba" />
                <stop offset="1" stopColor="#66d2d8" />
              </linearGradient>
            </defs>
            <circle cx="60" cy="60" r={R} fill="none" stroke="rgba(255,255,255,.08)" strokeWidth="8" />
            <circle
              cx="60" cy="60" r={R} fill="none" stroke="url(#lockRing)" strokeWidth="8" strokeLinecap="round"
              strokeDasharray={C} strokeDashoffset={C * (1 - pct)}
              style={{ transition: "stroke-dashoffset .8s ease", filter: "drop-shadow(0 0 6px rgba(43,179,186,.55))" }}
            />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <svg viewBox="0 0 24 24" className="h-9 w-9 text-brand-400" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
              <rect x="4.5" y="10.5" width="15" height="10" rx="2.5" />
              <path d="M8 10.5V7.5a4 4 0 0 1 8 0v3" />
              <circle cx="12" cy="15.5" r="1.3" fill="currentColor" stroke="none" />
            </svg>
            <span className="mt-1 text-xs font-bold text-ink">{Math.round(pct * 100)}%</span>
          </div>
        </div>

        <h2 className="relative mt-4 text-2xl font-extrabold text-ink">Unlock the chat</h2>
        <p className="relative mx-auto mt-1 max-w-sm text-sm text-gray-400">
          Chat opens once you have earned {unlockAt.toLocaleString()} points from offers and surveys.
        </p>

        <div className="relative mt-5 flex items-stretch justify-center gap-3">
          <div className="min-w-[120px] rounded-lg border border-white/10 bg-white/[0.04] px-4 py-2.5">
            <div className="text-xl font-extrabold text-ink">{have.toLocaleString()}</div>
            <div className="text-[11px] uppercase tracking-wide text-gray-500">earned</div>
          </div>
          <div className="min-w-[120px] rounded-lg border border-brand-500/40 bg-brand-500/10 px-4 py-2.5">
            <div className="text-xl font-extrabold text-brand-400">{left.toLocaleString()}</div>
            <div className="text-[11px] uppercase tracking-wide text-gray-500">points to go</div>
          </div>
        </div>
      </div>

      <div className="border-t border-white/10 bg-black/10 px-6 py-5">
        <p className="text-xs font-bold uppercase tracking-wide text-gray-500">What you get</p>
        <ul className="mt-3 space-y-2.5">
          {perks.map((t) => (
            <li key={t} className="flex items-center gap-3 text-sm text-ink">
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-brand-500/15 text-brand-400">
                <svg viewBox="0 0 24 24" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>
              </span>
              {t}
            </li>
          ))}
        </ul>
        <Link href="/home" className="fd-btn mt-5 flex w-full items-center justify-center gap-2 rounded-lg py-3 font-bold">
          Start earning
          <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12h14M13 6l6 6-6 6" /></svg>
        </Link>
      </div>
    </div>
  );
}
