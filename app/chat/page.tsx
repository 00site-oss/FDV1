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
    const pct = Math.min(100, (state.earned / state.unlockAt) * 100);
    return (
      <AppShell anyRole title="Chat">
        <div className="mx-auto max-w-md rounded-md border border-[#d3deec] bg-white p-6 text-center shadow-sm">
          <div className="text-4xl">🔒</div>
          <h2 className="mt-2 text-xl font-bold text-[#141c26]">Chat is locked</h2>
          <p className="mt-1 text-sm text-gray-600">
            Earn {state.unlockAt.toLocaleString()} points from surveys and offers to join the chat.
          </p>
          <div className="mt-4 h-3 overflow-hidden rounded-full bg-[#dfe7f2]">
            <div className="h-full rounded-full bg-[#2f6bc4]" style={{ width: `${pct}%` }} />
          </div>
          <p className="mt-2 text-sm font-semibold text-ink">
            {Math.floor(state.earned).toLocaleString()} / {state.unlockAt.toLocaleString()} points earned
          </p>
          <Link href="/home" className="fd-btn mt-5 inline-block rounded-md px-6 py-2.5 font-bold">Earn points</Link>
        </div>
      </AppShell>
    );
  }

  return (
    <AppShell anyRole title="Chat" subtitle="Be friendly. No spam, referral links or personal details.">
      <div className="flex h-[65vh] min-h-[420px] flex-col overflow-hidden rounded-md border border-[#d3deec] bg-white shadow-sm">
        <div
          ref={box}
          onScroll={(e) => {
            const el = e.currentTarget;
            stick.current = el.scrollHeight - el.scrollTop - el.clientHeight < 60;
          }}
          className="flex-1 space-y-2 overflow-y-auto bg-[#f7f9fc] p-4"
        >
          {msgs.length === 0 && <p className="py-10 text-center text-sm text-gray-500">No messages yet. Say hi!</p>}
          {msgs.map((m) => (
            <div key={m.id} className="group flex items-start gap-2">
              <span className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-bold text-white ${m.role === "admin" ? "bg-[#e2453b]" : "bg-[#2f6bc4]"}`}>
                {m.name.slice(0, 1).toUpperCase()}
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex items-baseline gap-2 text-xs">
                  <span className="font-bold text-[#1d3d6b]">{m.name}</span>
                  {m.role === "admin" && <span className="rounded bg-[#e2453b] px-1.5 text-[10px] font-bold uppercase text-white">Admin</span>}
                  <span className="text-gray-400">{new Date(m.created_at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}</span>
                  {state.isAdmin && (
                    <button onClick={() => remove(m.id)} className="ml-auto text-red-600 opacity-0 transition hover:underline group-hover:opacity-100">Delete</button>
                  )}
                </div>
                <p className="break-words text-[15px] text-ink">{m.body}</p>
              </div>
            </div>
          ))}
        </div>
        <form onSubmit={send} className="border-t border-gray-200 bg-white p-3">
          {err && <p className="mb-2 text-sm text-red-600">{err}</p>}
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
