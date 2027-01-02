"use client";

import React, { useEffect, useState } from "react";
import { api } from "@/lib/client";
import { timeAgo } from "@/lib/format";
import { useAuth } from "./providers/AuthProvider";

export type Log = { id: string; type: "earned" | "cashout" | "chargeback"; what: string; points: number; cents: number; credits: number; pending: boolean; at: string; me: boolean; name: string };

const SHOW = [["all", "All"], ["earned", "Earned"], ["cashout", "Cashed out"], ["chargeback", "Chargebacks"], ["mine", "Only mine"]] as const;
const EMPTY: Record<string, string> = { chargeback: "You have no chargebacks.", mine: "Nothing from you yet." };

export const amount = (l: Log) =>
  l.type === "earned" ? `+${Math.floor(l.points).toLocaleString()}`
  : l.type === "chargeback" ? `−${Math.floor(l.points).toLocaleString()}`
  : l.credits > 0 ? `${l.credits.toLocaleString()} credit${l.credits === 1 ? "" : "s"}` : `$${(l.cents / 100).toFixed(2)}`;
const what = (l: Log) =>
  l.type === "chargeback" ? `${l.what} chargeback` : l.type === "cashout" ? `${l.what} ${l.pending ? "pending" : "cash-out"}` : l.what;
const TONE = { earned: "text-emerald-400", cashout: "text-ink", chargeback: "text-red-300" };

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
    <section aria-label="Activity log" className="fd-panel flex h-[48px] items-center gap-2.5 overflow-hidden pr-4 text-[13px]">
      <h2 className="flex shrink-0 items-center self-stretch border-r border-seam px-3 text-[13px] uppercase text-[#9DB9FF] md:px-4">Live:</h2>
      <div tabIndex={0} role="region" aria-label="Recent activity" className="no-scrollbar min-w-0 flex-1 overflow-x-auto">
        {logs && logs.length === 0 && <p className="text-gray-600">{EMPTY[show] ?? "Nothing here yet."}</p>}
        <ul className="flex gap-2 whitespace-nowrap pr-14">
          {logs?.map((l) => (
            <li key={l.id} title={timeAgo(l.at)} className="relative flex h-10 shrink-0 items-center gap-2 overflow-hidden rounded-[8px] border border-line bg-deep p-1">
              <span aria-hidden className="relative flex h-[30px] w-[30px] shrink-0 items-center justify-center rounded-[6px] bg-brand-600 font-head text-[14px] font-bold text-[#E6EDFF]">
                {user ? l.name.trim().charAt(0).toUpperCase() : <svg viewBox="0 0 24 24" className="h-[17px] w-[17px]" fill="currentColor"><circle cx="12" cy="8" r="4.2" /><path d="M4 20.500a8 8 0 0 1 16 0z" /></svg>}
              </span>
              <span className="relative">
                <span className="block max-w-[150px] truncate text-[11px] leading-[15px] text-gray-600">{what(l)}</span>
                <span className="block max-w-[130px] truncate text-[13px] font-semibold leading-[17px]">{l.me ? "You" : l.name}</span>
              </span>
              <span className={`relative ml-1 flex h-[30px] items-center rounded-[6px] bg-deep px-2 font-head text-[13px] font-bold tabular-nums ${TONE[l.type]}`}>{amount(l)}</span>
            </li>
          ))}
        </ul>
      </div>
      {/* fades out at the end; a mask on this scrolling row turned black in some browsers */}
      <span aria-hidden className="pointer-events-none relative z-10 -ml-[66px] w-14 shrink-0 self-stretch bg-gradient-to-r from-[#161F3C]/0 to-[#161F3C]" />
      {user && <span className="relative shrink-0 text-gray-600 hover:text-ink">
        <select value={show} onChange={(e) => setShow(e.target.value)} aria-label="Which logs to show" style={{ width: `calc(${SHOW.find(([v]) => v === show)![1].length}ch + 26px)` }} className="h-9 cursor-pointer appearance-none bg-transparent pr-5 text-right text-[13px] outline-none focus-visible:text-gold max-md:text-[16px]">
          {SHOW.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
        </select>
        <svg viewBox="0 0 24 24" aria-hidden className="pointer-events-none absolute right-0 top-1/2 h-3.5 w-3.5 -translate-y-1/2" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="M6 9l6 6 6-6" /></svg>
      </span>}
    </section>
  );
}
