"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { api } from "@/lib/client";

export type SupportMsg = { id: number; from_staff: boolean; body: string; created_at: string };

/** A member's private conversation with the site team. */
export default function SupportPanel() {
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
      <div className="flex items-center justify-between gap-2 border-b border-line px-3.5 py-2">
        <h2 className="text-[15px]">Support</h2>
        <span className="text-[13px] text-gold-note">Only you and our team</span>
      </div>
      <div ref={box} aria-live="polite" className="fd-scroll min-h-[220px] flex-[1_1_0px] overflow-y-auto px-3.5 py-3">
        <p className="text-gray-700">Missing points or a cash-out question? Tell us what happened and we&apos;ll answer here.</p>
        <Bubbles msgs={msgs ?? []} />
      </div>
      {err && <p role="alert" className="px-3.5 pb-2 text-red-300">{err}</p>}
      <form onSubmit={send} className="flex border-t border-line">
        <input value={text} onChange={(e) => setText(e.target.value)} maxLength={1000} aria-label="Write to support" placeholder="Write to support" className="h-11 min-w-0 flex-1 bg-deep px-3.5 text-[16px] text-ink outline-none focus:bg-panel-on md:text-[14px]" />
        <button disabled={busy || !text.trim()} className="bg-brand-600 px-4 font-head text-[13px] font-bold transition-colors hover:bg-brand-700 disabled:opacity-60">Send</button>
      </form>
    </>
  );
}

/** The messages. `staff` = seen by the admin, so the sides are swapped. */
export function Bubbles({ msgs, staff = false, name = "Member" }: { msgs: SupportMsg[]; staff?: boolean; name?: string }) {
  return (
    <div className="mt-3 flex flex-col gap-2">
      {msgs.map((m) => {
        const mine = m.from_staff === staff;
        return (
          <div key={m.id} title={new Date(m.created_at).toLocaleString()} className={`max-w-[88%] whitespace-pre-wrap break-words rounded-[14px] px-3 py-2 ${mine ? "self-end bg-[#2A2D37]" : "self-start bg-panel-on"}`}>
            <b className="block text-[13px]">{mine ? "You" : staff ? name : "FlyDollar support"}</b>
            {m.body}
          </div>
        );
      })}
    </div>
  );
}
