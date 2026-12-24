"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { api } from "@/lib/client";
import { DaySplit, SendButton, bubble, clock, composer, composerInput, dayLabel } from "./parts";

export type SupportMsg = { id: number; from_staff: boolean; body: string; created_at: string };

/** A member's private conversation with the site team. */
export default function SupportPanel({ head }: { head: React.ReactNode }) {
  const [msgs, setMsgs] = useState<SupportMsg[] | null>(null);
  const [text, setText] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const last = useRef(0);
  const box = useRef<HTMLDivElement>(null);

  const poll = useCallback(async () => {
    if (document.hidden && last.current) return;
    try {
      const { messages } = await api<{ messages: SupportMsg[] }>(`/api/support?after=${last.current}`);
      setMsgs((old) => (messages.length || !old ? [...(old ?? []), ...messages.filter((m) => !old?.some((o) => o.id === m.id))] : old));
      if (messages.length) last.current = messages[messages.length - 1].id;
    } catch { /* try again on the next tick */ }
  }, []);
  useEffect(() => {
    poll();
    const t = setInterval(poll, 8000);
    return () => clearInterval(t);
  }, [poll]);
  useEffect(() => { if (box.current) box.current.scrollTop = box.current.scrollHeight; }, [msgs]);

  const send = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!text.trim() || busy) return;
    setBusy(true);
    setErr("");
    try {
      await api("/api/support", { body: { body: text } });
      setText("");
      await poll();
    } catch (e2) {
      setErr((e2 as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <div className="flex min-h-[48px] items-center justify-between gap-2 border-b border-line px-3.5 py-2">
        {head}
        <span className="text-[13px] text-gray-700">Private</span>
      </div>
      <div ref={box} aria-live="polite" className="fd-scroll min-h-[220px] flex-[1_1_0px] overflow-y-auto px-3.5 py-3">
        <p className="text-gray-700">Missing points or a cash-out question? Tell us what happened and we&apos;ll answer here. Only you and our team can see this.</p>
        <Bubbles msgs={msgs ?? []} />
      </div>
      {err && <p role="alert" className="px-3.5 pb-2 text-red-300">{err}</p>}
      <form onSubmit={send} className="flex items-center gap-2 border-t border-line p-2.5">
        <div className={composer}><input value={text} onChange={(e) => setText(e.target.value)} maxLength={1000} aria-label="Write to support" placeholder="Write to support" className={`${composerInput} pr-4`} /></div>
        <SendButton disabled={busy || !text.trim()} />
      </form>
    </>
  );
}

/** The messages. `staff` = seen by the admin, so the sides are swapped. */
export function Bubbles({ msgs, staff = false, name = "Member" }: { msgs: SupportMsg[]; staff?: boolean; name?: string }) {
  return (
    <div className="mt-3 flex flex-col">
      {msgs.map((m, i) => {
        const mine = m.from_staff === staff;
        const first = msgs[i - 1]?.from_staff !== m.from_staff;
        const last = msgs[i + 1]?.from_staff !== m.from_staff;
        const newDay = !i || dayLabel(msgs[i - 1].created_at) !== dayLabel(m.created_at);
        return (
          <React.Fragment key={m.id}>
            {newDay && <DaySplit at={m.created_at} />}
            <div className={`flex max-w-[88%] flex-col ${mine ? "items-end self-end" : "items-start self-start"} ${first ? "mt-2" : "mt-0.5"}`}>
              {first && !mine && <b className="mb-0.5 pl-1 text-[13px] text-mint">{staff ? name : "FlyDollar support"}</b>}
              <p title={new Date(m.created_at).toLocaleString()} className={`max-w-full whitespace-pre-wrap break-words ${bubble(mine, last)}`}>{m.body}</p>
              {last && <time dateTime={m.created_at} className="mt-0.5 px-1 text-[11px] text-gray-500">{clock(m.created_at)}</time>}
            </div>
          </React.Fragment>
        );
      })}
    </div>
  );
}
