"use client";

import React, { useEffect, useState } from "react";
import { api } from "@/lib/client";
import { timeAgo } from "@/lib/format";
import NavIcon from "./NavIcon";
import { useAuth } from "./providers/AuthProvider";

export type Log = { id: string; type: "earned" | "cashout" | "chargeback"; what: string; points: number; cents: number; credits: number; pending: boolean; at: string; me: boolean; name: string };

const SHOW = [["all", "All"], ["earned", "Earned"], ["cashout", "Cashed out"], ["chargeback", "Chargebacks"], ["mine", "Only mine"]] as const;
const EMPTY: Record<string, string> = { chargeback: "You have no chargebacks.", mine: "Nothing from you yet." };

export const amount = (l: Log) =>
  l.type === "earned" ? `+${Math.floor(l.points).toLocaleString()}`
  : l.type === "chargeback" ? `−${Math.floor(l.points).toLocaleString()}`
  : l.credits > 0 ? `${l.credits.toLocaleString()} credit${l.credits === 1 ? "" : "s"}` : `$${(l.cents / 100).toFixed(2)}`;
export const what = (l: Log) =>
  l.type === "chargeback" ? `${l.what} chargeback` : l.type === "cashout" ? `${l.what} ${l.pending ? "pending" : "cash-out"}` : l.what;
const TONE = { earned: "text-[#5BD6A0]", cashout: "text-white", chargeback: "text-[#FF9AA6]" };

/** What happened on the site, newest first. Loads again every 20 seconds. Visitors see it without names. */
export function useLogs(show = "all") {
  const [logs, setLogs] = useState<Log[] | null>(null);
  useEffect(() => {
    let live = true;
    const load = () => !document.hidden && api<{ logs: Log[] }>(`/api/logs?show=${show}`).then((d) => live && setLogs(d.logs)).catch(() => {});
    load();
    const t = setInterval(load, 20000);
    return () => { live = false; clearInterval(t); };
  }, [show]);
  return logs;
}

/** LIVE: a slim line under the header: partner, amount and member. Scrolls sideways. `wrap` = the page's width. */
export default function ActivityLog({ wrap }: { wrap: string }) {
  const { user } = useAuth();
  const [show, setShow] = useState("all");
  const logs = useLogs(show);

  return (
    <section aria-label="Activity log" className="bg-navy-2 text-[14px] text-white">
      <div className={`flex h-10 items-center ${wrap}`}>
        <h2 className="shrink-0 pr-4 text-[14px] tracking-normal">Live</h2>
        <div tabIndex={0} role="region" aria-label="Recent activity" className="no-scrollbar h-full min-w-0 flex-1 overflow-x-auto">
          {logs && logs.length === 0 && <p className="py-2.5 text-navy-text">{EMPTY[show] ?? "Nothing here yet."}</p>}
          <ul className="flex h-full items-center whitespace-nowrap pr-12">
            {logs?.map((l) => (
              <li key={l.id} title={timeAgo(l.at)} className="shrink-0 border-l border-navy-3 px-3.5 leading-5">
                <span className="text-navy-text">{l.me ? "You" : l.name}, {what(l)}</span> <b className={`tabular-nums ${TONE[l.type]}`}>{amount(l)}</b>
              </li>
            ))}
          </ul>
        </div>
        {/* fades out at the end instead of cutting a word in half */}
        <span aria-hidden className="pointer-events-none relative z-10 -ml-12 w-12 shrink-0 self-stretch bg-gradient-to-r from-navy-2/0 to-navy-2" />
        {user && (
          <span className="relative shrink-0 text-navy-text hover:text-white">
            <select value={show} onChange={(e) => setShow(e.target.value)} aria-label="Which logs to show" style={{ width: `calc(${SHOW.find(([v]) => v === show)![1].length}ch + 28px)` }} className="h-9 cursor-pointer appearance-none bg-transparent pr-5 text-right text-[14px] outline-none focus-visible:text-white max-md:text-[16px]">
              {SHOW.map(([v, l]) => <option key={v} value={v} className="text-ink">{l}</option>)}
            </select>
            <NavIcon name="down" className="pointer-events-none absolute right-0 top-1/2 h-4 w-4 -translate-y-1/2" />
          </span>
        )}
      </div>
    </section>
  );
}
