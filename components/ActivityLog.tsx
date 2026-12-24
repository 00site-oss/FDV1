"use client";

import React, { useEffect, useState } from "react";
import { api } from "@/lib/client";
import { timeAgo } from "@/lib/format";

type Log = { id: string; type: "earned" | "cashout" | "chargeback"; what: string; points: number; cents: number; credits: number; pending: boolean; at: string; me: boolean; name: string };

const SHOW = [["all", "All"], ["earned", "Earned"], ["cashout", "Cashed out"], ["chargeback", "Chargebacks"], ["mine", "Only mine"]] as const;
const EMPTY: Record<string, string> = { chargeback: "You have no chargebacks.", mine: "Nothing from you yet." };

const amount = (l: Log) =>
  l.type === "earned" ? `+${Math.floor(l.points).toLocaleString()}`
  : l.type === "chargeback" ? `−${Math.floor(l.points).toLocaleString()}`
  : l.credits > 0 ? `${l.credits.toLocaleString()} credit${l.credits === 1 ? "" : "s"}` : `$${(l.cents / 100).toFixed(2)}`;
const what = (l: Log) =>
  l.type === "chargeback" ? `Chargeback, ${l.what}` : l.type === "cashout" ? `${l.pending ? "Cash-out pending" : "Cash-out"}, ${l.what}` : l.what;
const TONE = { earned: "text-mint-note", cashout: "text-[#FFC76B]", chargeback: "text-[#FF8A96]" };

/** One slim line of what's happening on the site, newest first. Scrolls sideways. */
export default function ActivityLog() {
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
    <section aria-label="Activity log" className="flex h-10 bg-panel-dark">
      <label className="flex shrink-0 items-center border-r border-line pl-4 font-head text-[14px] font-bold">
        Logs
        <select value={show} onChange={(e) => setShow(e.target.value)} aria-label="Which logs to show" className="ml-1.5 h-10 max-w-[118px] cursor-pointer bg-transparent px-1.5 text-[16px] font-semibold text-gray-700 md:text-[13px] outline-none focus-visible:text-mint">
          {SHOW.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
        </select>
      </label>
      <div tabIndex={0} role="region" aria-label="Recent activity" className="no-scrollbar flex min-w-0 flex-1 overflow-x-auto">
        {logs && logs.length === 0 && <p className="flex items-center px-4 text-[13px] text-gray-600">{EMPTY[show] ?? "Nothing here yet."}</p>}
        <ul className="flex whitespace-nowrap text-[13px]">
          {logs?.map((l) => (
            <li key={l.id} title={timeAgo(l.at)} className="flex items-center gap-1.5 border-r border-line px-3.5">
              <b className="max-w-[140px] truncate">{l.me ? "You" : l.name}</b>
              <span className="text-gray-700">{what(l)}</span>
              <b className={TONE[l.type]}>{amount(l)}</b>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
