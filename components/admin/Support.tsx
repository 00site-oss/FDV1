"use client";

import React, { useEffect, useState } from "react";
import { api } from "@/lib/client";
import { Bubbles, type SupportMsg } from "@/components/chat/SupportPanel";
import { timeAgo } from "@/lib/format";
import { Empty, Head, Loading, box, btn, input, list, type SectionProps } from "./ui";

export type Thread = { user_id: number; email: string; name: string | null; banned: boolean; body: string; created_at: string; from_staff: boolean; waiting: boolean };

/** Members' support conversations: pick one on the left, answer on the right. */
export default function Support({ act, tick }: SectionProps) {
  const [threads, setThreads] = useState<Thread[] | null>(null);
  const [who, setWho] = useState<number | null>(null);
  const [msgs, setMsgs] = useState<SupportMsg[]>([]);
  const [text, setText] = useState("");

  useEffect(() => {
    let live = true;
    const load = () => {
      api<{ threads: Thread[] }>("/api/admin/support").then((d) => live && setThreads(d.threads)).catch(() => {});
      if (who) api<{ messages: SupportMsg[] }>(`/api/admin/support/${who}`).then((d) => live && setMsgs(d.messages)).catch(() => {});
    };
    load();
    const t = setInterval(load, 10000);
    return () => { live = false; clearInterval(t); };
  }, [who, tick]);

  const t = threads?.find((x) => x.user_id === who);
  const send = (e: React.FormEvent) => {
    e.preventDefault();
    act(async () => { await api(`/api/admin/support/${who}`, { body: { body: text } }); setText(""); return "Reply sent."; });
  };

  return (
    <>
      <Head title="Support">Messages members send from the Support side of the chat.</Head>
      {!threads ? <Loading /> : !threads.length ? <Empty>No messages yet.</Empty> : (
        <div className="grid items-start gap-3 lg:grid-cols-[250px_minmax(0,1fr)]">
          <ul className={`${list} max-h-[520px] overflow-y-auto`}>
            {threads.map((x) => (
              <li key={x.user_id}>
                <button type="button" aria-pressed={x.user_id === who} onClick={() => { if (x.user_id !== who) { setMsgs([]); setText(""); setWho(x.user_id); } }} className={`block w-full px-3.5 py-2.5 text-left hover:bg-panel-on ${x.user_id === who ? "bg-panel-on" : ""}`}>
                  <span className="flex items-baseline gap-2">
                    <b className="min-w-0 flex-1 truncate font-semibold">{x.name || x.email}</b>
                    <span className="text-[12px] text-gray-500">{timeAgo(x.created_at)}</span>
                  </span>
                  <span className="flex items-center gap-2">
                    <span className="min-w-0 flex-1 truncate text-[13px] text-gray-600">{x.from_staff ? "You: " : ""}{x.body}</span>
                    {x.waiting && <span className="rounded-full bg-brand-600 px-1.5 text-[12px] font-semibold text-white">New</span>}
                  </span>
                </button>
              </li>
            ))}
          </ul>
          {t ? (
            <div className={`${box} p-4`}>
              <p className="break-all font-semibold">{t.name || "No name"} <span className="font-normal text-gray-500">{t.email}, #{t.user_id}{t.banned && ", suspended"}</span></p>
              <div className="max-h-[360px] overflow-y-auto"><Bubbles msgs={msgs} staff name={t.name || t.email} /></div>
              <form className="mt-3 flex items-end gap-2" onSubmit={send}>
                <textarea value={text} onChange={(e) => setText(e.target.value)} maxLength={1000} rows={2} aria-label="Your reply" placeholder="Your reply" className={input} />
                <button className={btn} disabled={!text.trim()}>Send</button>
              </form>
            </div>
          ) : <Empty>Pick a conversation to read and answer it.</Empty>}
        </div>
      )}
    </>
  );
}
