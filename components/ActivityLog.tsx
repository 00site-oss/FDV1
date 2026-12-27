"use client";

import React, { useEffect, useState } from "react";
import { api } from "@/lib/client";
import { timeAgo } from "@/lib/format";
import { useAuth } from "./providers/AuthProvider";

type Log = { id: string; type: "earned" | "cashout" | "chargeback"; what: string; points: number; cents: number; credits: number; pending: boolean; at: string; me: boolean; name: string };

const SHOW = [["all", "All"], ["earned", "Earned"], ["cashout", "Cashed out"], ["chargeback", "Chargebacks"], ["mine", "Only mine"]] as const;
const EMPTY: Record<string, string> = { chargeback: "You have no chargebacks.", mine: "Nothing from you yet." };

const amount = (l: Log) =>
  l.type === "earned" ? `+${Math.floor(l.points).toLocaleString()}`
  : l.type === "chargeback" ? `−${Math.floor(l.points).toLocaleString()}`
  : l.credits > 0 ? `${l.credits.toLocaleString()} credit${l.credits === 1 ? "" : "s"}` : `$${(l.cents / 100).toFixed(2)}`;
const what = (l: Log) =>
  l.type === "chargeback" ? `${l.what} chargeback` : l.type === "cashout" ? `${l.what} ${l.pending ? "pending" : "cash-out"}` : l.what;
const BIG = 500; // points from here on show in light blue
const TONE = { earned: "text-[#FFC27A]", cashout: "text-ink", chargeback: "text-[#FFB3BA]" };

/** LIVE: a slim row of cards with what's happening on the site, newest first: avatar, partner, member and amount. Scrolls sideways. Visitors see it without names. */
export default function ActivityLog() {
  const { user } = useAuth();
  const [show, setShow] = useState("all");
  const [logs, setLogs] = useState<Log[] | null>(null);

  useEffect(() => {
    let live = true;
    const load = () => !document.hidden && api<{ logs: Log[] }>(`/api/logs?show=${show}`).then((d) => live && setLogs(d.logs)).catch(() => {});
    load();
    const t = setInterval(load, 20000);
    return () => { live = false; clearInterval(t); };
  }, [show]);

  return (
    <section aria-label="Activity log" className="flex h-[46px] items-center border-b-2 gl-line gl-live pr-4 text-[13px] md:border-x-2">
      <h2 className="flex shrink-0 items-center self-stretch border-r-2 gl-line px-3 text-[13px] uppercase tracking-[.02em] md:px-4">Live:</h2>
      <div tabIndex={0} role="region" aria-label="Recent activity" className="no-scrollbar h-full min-w-0 flex-1 overflow-x-auto">
        {logs && logs.length === 0 && <p className="px-3 py-3 text-gray-600">{EMPTY[show] ?? "Nothing here yet."}</p>}
        <ul className="flex h-full whitespace-nowrap pr-12">
          {logs?.map((l) => (
            <li key={l.id} title={timeAgo(l.at)} className="relative flex shrink-0 items-center gap-1 overflow-hidden gl-chip py-1 pl-1 pr-1.5">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/mark.svg" alt="" className="pointer-events-none absolute -bottom-2 left-[42%] h-[46px] w-auto -rotate-12 opacity-30" />
              <span aria-hidden className="relative flex h-[30px] w-[30px] shrink-0 items-center justify-center font-head text-[16px] font-bold text-white">
                {user ? l.name.trim().charAt(0).toUpperCase() : <svg viewBox="0 0 24 24" className="h-[17px] w-[17px]" fill="currentColor"><circle cx="12" cy="8" r="4.2" /><path d="M4 20.500a8 8 0 0 1 16 0z" /></svg>}
              </span>
              <span className="relative">
                <span className="block max-w-[150px] truncate text-[11px] leading-[15px] text-gray-800">{what(l)}</span>
                <span className="block max-w-[130px] truncate text-[13px] font-semibold leading-[17px]">{l.me ? "You" : l.name}</span>
              </span>
              <span className={`relative ml-1 flex h-[30px] items-center rounded-[2px] bg-[#081428]/80 px-2 font-head text-[13px] font-bold tabular-nums ${l.type === "earned" && l.points >= BIG ? "text-[#6FE3FF]" : TONE[l.type]}`}>{amount(l)}</span>
            </li>
          ))}
        </ul>
      </div>
      <span aria-hidden className="fd-fade pointer-events-none relative z-10 -ml-12 w-12 shrink-0 self-stretch" />
      {user && <span className="relative shrink-0 text-gray-800 hover:text-ink">
        <select value={show} onChange={(e) => setShow(e.target.value)} aria-label="Which logs to show" style={{ width: `calc(${SHOW.find(([v]) => v === show)![1].length}ch + 26px)` }} className="h-9 cursor-pointer appearance-none bg-transparent pr-5 text-right text-[13px] outline-none focus-visible:text-gold max-md:text-[16px]">
          {SHOW.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
        </select>
        <svg viewBox="0 0 24 24" aria-hidden className="pointer-events-none absolute right-0 top-1/2 h-3.5 w-3.5 -translate-y-1/2" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="M6 9l6 6 6-6" /></svg>
      </span>}
    </section>
  );
}
