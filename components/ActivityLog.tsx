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
  l.type === "chargeback" ? `Chargeback, ${l.what}` : l.type === "cashout" ? `${l.pending ? "Cash-out pending" : "Cash-out"}, ${l.what}` : l.what;
const TONE = { earned: "text-gold-note", cashout: "text-ink", chargeback: "text-[#FF8A96]" };

/** LIVE: one slim line of what's happening on the site, newest first. Scrolls sideways. Visitors see it without names. */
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
    <section aria-label="Activity log" className="flex h-10 items-center gap-4 border-b border-seam bg-panel pr-4 text-[13px] md:border-x">
      <h2 className="flex shrink-0 items-center self-stretch gap-2 border-r border-seam px-3.5 text-[13px] !tracking-normal md:px-4"><span aria-hidden className="h-1.5 w-1.5 rounded-full bg-brand-500" />Live</h2>
      <div tabIndex={0} role="region" aria-label="Recent activity" className="fd-fade no-scrollbar min-w-0 flex-1 overflow-x-auto">
        {logs && logs.length === 0 && <p className="text-gray-600">{EMPTY[show] ?? "Nothing here yet."}</p>}
        <ul className="flex gap-7 whitespace-nowrap pr-14">
          {logs?.map((l) => (
            <li key={l.id} title={timeAgo(l.at)} className="flex items-center gap-1.5">
              <span className="max-w-[140px] truncate font-semibold">{l.me ? "You" : l.name}</span>
              <span className="text-gray-600">{what(l)}</span>
              <span className={`font-semibold tabular-nums ${TONE[l.type]}`}>{amount(l)}</span>
            </li>
          ))}
        </ul>
      </div>
      {user && <span className="relative shrink-0 text-gray-600 hover:text-ink">
        <select value={show} onChange={(e) => setShow(e.target.value)} aria-label="Which logs to show" style={{ width: `calc(${SHOW.find(([v]) => v === show)![1].length}ch + 26px)` }} className="h-9 cursor-pointer appearance-none bg-transparent pr-5 text-right text-[13px] outline-none focus-visible:text-gold max-md:text-[16px]">
          {SHOW.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
        </select>
        <svg viewBox="0 0 24 24" aria-hidden className="pointer-events-none absolute right-0 top-1/2 h-3.5 w-3.5 -translate-y-1/2" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="M6 9l6 6 6-6" /></svg>
      </span>}
    </section>
  );
}
