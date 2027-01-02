"use client";

import React, { useCallback, useEffect, useState } from "react";
import { api } from "@/lib/client";
import SupportThread from "@/components/chat/SupportThread";
import { timeAgo } from "@/lib/format";
import { Empty, Head, Loading, box, list, type SectionProps } from "./ui";

export type Thread = { user_id: number; email: string; name: string | null; banned: boolean; body: string; created_at: string; from_staff: boolean; waiting: boolean };

/** Members' support conversations: pick one on the left, answer on the right. */
export default function Support({ act, tick }: SectionProps) {
  const [threads, setThreads] = useState<Thread[] | null>(null);
  const [who, setWho] = useState<number | null>(null);

  const load = useCallback(() => { api<{ threads: Thread[] }>("/api/admin/support").then((d) => setThreads(d.threads)).catch(() => {}); }, []);
  useEffect(() => {
    load();
    const t = setInterval(load, 10000);
    return () => clearInterval(t);
  }, [load, tick]);

  const t = threads?.find((x) => x.user_id === who);

  return (
    <>
      <Head title="Support">Messages members send from the Support side of the chat.</Head>
      {!threads ? <Loading /> : !threads.length ? <Empty>No messages yet.</Empty> : (
        <div className="grid items-start gap-3 lg:grid-cols-[250px_minmax(0,1fr)]">
          <ul className={`${list} max-h-[520px] overflow-y-auto`}>
            {threads.map((x) => (
              <li key={x.user_id}>
                <button type="button" aria-pressed={x.user_id === who} onClick={() => setWho(x.user_id)} className={`block w-full px-3.5 py-2.5 text-left hover:bg-panel-on ${x.user_id === who ? "bg-panel-on" : ""}`}>
                  <span className="flex items-baseline gap-2">
                    <b className="min-w-0 flex-1 truncate font-semibold">{x.name || x.email}</b>
                    <span className="text-[12px] text-gray-500">{timeAgo(x.created_at)}</span>
                  </span>
                  <span className="flex items-center gap-2">
                    <span className="min-w-0 flex-1 truncate text-[13px] text-gray-600">{x.from_staff ? "You: " : ""}{x.body || "Sent a file"}</span>
                    {x.waiting && <span className="rounded-full bg-brand-600 px-1.5 text-[12px] font-semibold text-[#E6EDFF]">New</span>}
                  </span>
                </button>
              </li>
            ))}
          </ul>
          {t ? (
            <div className={`${box} flex h-[520px] min-w-0 flex-col overflow-hidden`}>
              <p className="break-all border-b border-line px-3.5 py-2.5 font-semibold">{t.name || "No name"} <span className="font-normal text-gray-500">{t.email}, #{t.user_id}{t.banned && ", suspended"}</span></p>
              <SupportThread key={t.user_id} path={`/api/admin/support/${t.user_id}`} other={t.name || t.email} staff onSent={() => act(async () => {})} />
            </div>
          ) : <Empty>Pick a conversation to read and answer it.</Empty>}
        </div>
      )}
    </>
  );
}
