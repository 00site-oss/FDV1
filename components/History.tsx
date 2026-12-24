"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { api } from "@/lib/client";
import { dayLabel } from "./chat/parts";

type Entry = { id: number; kind: string; reason: string; delta: number; created_at: string };

const KIND: Record<string, { label: string; icon: string; tone: string }> = {
  offer: { label: "Earned", icon: "M5 12.5l4.5 4.5L19 7.5", tone: "bg-emerald-400/15 text-emerald-400" },
  reversal: { label: "Taken back by partner", icon: "M9 14l-5-5 5-5M4 9h11a5 5 0 0 1 0 10h-3", tone: "bg-red-500/15 text-[#FF8A96]" },
  withdrawal: { label: "Cash-out", icon: "M3 7h18v12H3zM16 13h2M3 7l3-3h12l3 3", tone: "bg-[#FFC76B]/15 text-[#FFC76B]" },
  refund: { label: "Points returned", icon: "M15 14l5-5-5-5M20 9H9a5 5 0 0 0 0 10h3", tone: "bg-emerald-400/15 text-emerald-400" },
  bonus: { label: "Bonus code", icon: "M4 11h16v9H4zM3 7h18v4H3zM12 7v13M12 7c-1.5-3-5-3-5-1s3 1 5 1c2 0 5 1 5-1s-3.5-2-5 1", tone: "bg-emerald-400/15 text-emerald-400" },
  game: { label: "Game win", icon: "M3 5h18v14H3zM3 9.7h18M3 14.3h18M9 5v14M15 5v14", tone: "bg-emerald-400/15 text-emerald-400" },
  admin: { label: "Changed by FlyDollar", icon: "M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z", tone: "bg-gray-100 text-gray-700" },
};
const TYPES = [["", "All"], ["earned", "Earned"], ["cashout", "Cash-outs"], ["back", "Taken back"], ["other", "Other"]] as const;
const signed = (n: number) => `${n >= 0 ? "+" : "−"}${Math.floor(Math.abs(n)).toLocaleString()}`;

export const RoundIcon = ({ d, tone }: { d: string; tone: string }) => (
  <span aria-hidden className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${tone}`}>
    <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d={d} /></svg>
  </span>
);

/**
 * The member's points history, grouped by day.
 * `browse`: with filters, search and "Show more". `day`: only what counts as earnings on that day. `limit`: just the latest few.
 */
export default function History({ browse = false, day, limit, onLink }: { browse?: boolean; day?: string; limit?: number; onLink?: () => void }) {
  const [type, setType] = useState("");
  const [q, setQ] = useState("");
  const [list, setList] = useState<{ items: Entry[]; more: boolean } | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback((before?: number) => {
    const p = new URLSearchParams({ type: day ? "day" : type, q, tz: Intl.DateTimeFormat().resolvedOptions().timeZone });
    if (day) p.set("day", day);
    if (before) p.set("before", String(before));
    return api<{ items: Entry[]; more: boolean }>(`/api/history?${p}`);
  }, [type, q, day]);

  useEffect(() => {
    let live = true;
    const t = setTimeout(() => load().then((d) => live && setList(d)).catch(() => {}), q ? 250 : 0); // wait while typing
    return () => { live = false; clearTimeout(t); };
  }, [load, q]);

  const more = async () => {
    if (!list) return;
    setBusy(true);
    try {
      const d = await load(list.items[list.items.length - 1].id);
      setList({ items: [...list.items, ...d.items], more: d.more });
    } catch { /* the button stays, so they can try again */ } finally { setBusy(false); }
  };

  const items = limit ? list?.items.slice(0, limit) : list?.items;
  const days: { label: string; items: Entry[] }[] = [];
  for (const e of items ?? []) {
    const label = dayLabel(e.created_at);
    if (days[days.length - 1]?.label !== label) days.push({ label, items: [] });
    days[days.length - 1].items.push(e);
  }

  return (
    <div>
      {browse && (
        <div className="mb-3 flex flex-col gap-2.5">
          <input type="search" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search history" placeholder="Search, e.g. TimeWall" className="h-10 w-full rounded-[4px] border border-field bg-deep px-3 text-[16px] text-ink outline-none focus:border-mint md:text-[14px]" />
          <div className="no-scrollbar flex gap-1.5 overflow-x-auto">
            {TYPES.map(([v, l]) => (
              <button key={v} type="button" aria-pressed={type === v} onClick={() => setType(v)} className={`min-h-[36px] shrink-0 rounded-full border px-3 text-[13px] font-semibold transition-colors md:min-h-[30px] ${type === v ? "border-mint-note bg-mint-note text-mint-ink" : "border-gray-300 text-gray-700 hover:border-field hover:text-ink"}`}>{l}</button>
            ))}
          </div>
        </div>
      )}
      {!items ? <p className="py-3 text-gray-500">Loading…</p> : !items.length ? (
        <p className="py-3 text-gray-600">
          {day ? "No points on this day." : q || type ? "Nothing found. Try another filter or word." : <>Nothing yet. <Link href="/home" onClick={onLink} className="font-semibold text-brand-400 hover:underline">Start earning</Link></>}
        </p>
      ) : days.map((d) => (
        <section key={d.label}>
          {!day && <h3 className="mt-3 border-b border-line pb-1.5 text-[13px] !font-semibold text-gray-600 first:mt-0">{d.label}</h3>}
          <ul className="divide-y divide-line">
            {d.items.map((e) => {
              const k = KIND[e.kind] ?? KIND.admin;
              return (
                <li key={e.id} className="flex items-center gap-3 py-2.5">
                  <RoundIcon d={k.icon} tone={k.tone} />
                  <span className="min-w-0 flex-1">
                    <span className="line-clamp-2 break-words font-semibold leading-snug">{e.reason || k.label}</span>
                    <span className="block text-[13px] text-gray-500">{k.label}, {new Date(e.created_at).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })}</span>
                  </span>
                  <b className={`shrink-0 tabular-nums ${e.delta >= 0 ? "text-emerald-400" : "text-[#FF8A96]"}`}>{signed(e.delta)}</b>
                </li>
              );
            })}
          </ul>
        </section>
      ))}
      {(browse || day) && list?.more && (
        <button type="button" onClick={more} disabled={busy} className="mt-2 min-h-[40px] w-full rounded-[4px] border border-gray-300 text-[13px] font-semibold text-gray-800 hover:border-field hover:text-ink disabled:opacity-60">{busy ? "Loading…" : "Show more"}</button>
      )}
    </div>
  );
}
