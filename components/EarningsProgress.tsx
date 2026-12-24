"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { api } from "@/lib/client";
import CashoutSteps from "./CashoutSteps";
import History from "./History";
import PayoutBadge from "./PayoutBadge";

type Data = {
  balance: number;
  days: { day: string; points: number; reversed: number }[];
  methods: { id: number; name: string; logo: string; kind: string; need: number }[];
  latest: { id: number; method_name: string; usd_cents: number; credits: number; status: string; created_at: string; handled_at: string | null } | null;
  paidCents: number;
  pendingCents: number;
};

const num = (n: number) => Math.floor(n).toLocaleString();
const usd = (cents: number) => `$${(cents / 100).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const dayName = (d: string, opt: Intl.DateTimeFormatOptions) => new Date(`${d}T12:00:00`).toLocaleDateString(undefined, opt);
const card = "min-w-0 rounded-[8px] border border-line bg-panel-dark p-4";

/** Balance and next cash-out, earnings per day, and where the latest cash-out is. On Earn and Cash out. */
export default function EarningsProgress({ refreshKey, onReady }: { refreshKey?: unknown; onReady?: () => void }) {
  const [d, setD] = useState<Data | null>(null);
  const [day, setDay] = useState<string | null>(null); // opened in the chart
  useEffect(() => {
    let live = true;
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
    api<Data>(`/api/progress?tz=${encodeURIComponent(tz)}`).then((x) => live && setD(x)).catch(() => {});
    return () => { live = false; };
  }, [refreshKey]);

  const ready = !!d;
  useEffect(() => { if (ready) onReady?.(); }, [ready, onReady]);

  if (!d) return <div aria-label="Loading" className="mb-4 h-[196px] animate-pulse rounded-[8px] bg-panel-dark" />;
  const l = d.latest;
  return (
    <section aria-label="Your progress" className="mb-4 grid gap-2.5 lg:grid-cols-2 xl:grid-cols-3">
      <Balance d={d} />
      <Earned days={d.days} day={day} onDay={setDay} />
      <div className={`${card} flex flex-col max-lg:order-3 lg:max-xl:col-span-2`}>
        <h2 className="text-[14px]">Withdrawals</h2>
        <dl className="mt-1.5 flex gap-6">
          <div><dd className="font-head text-[20px] font-bold leading-tight">{usd(d.paidCents)}</dd><dt className="text-[13px] text-gray-600">Paid out</dt></div>
          <div><dd className="font-head text-[20px] font-bold leading-tight">{usd(d.pendingCents)}</dd><dt className="text-[13px] text-gray-600">On the way</dt></div>
        </dl>
        {l ? (
          <div className="mt-auto pt-4">
            <p className="mb-2.5 text-[13px] text-gray-700">Latest: <b className="text-ink">{l.credits > 0 ? `${num(l.credits)} credit${l.credits === 1 ? "" : "s"}` : usd(l.usd_cents)}</b>, {l.method_name}</p>
            <CashoutSteps status={l.status} created={l.created_at} handled={l.handled_at} />
          </div>
        ) : <p className="mt-auto pt-4 text-[13px] text-gray-600">You haven&apos;t cashed out yet. Your first request will show here, step by step.</p>}
      </div>
      {day && (
        <div className={`${card} col-span-full max-lg:order-2`}>
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-[14px]">{dayName(day, { weekday: "long", month: "long", day: "numeric" })}: {num(d.days.find((x) => x.day === day)?.points ?? 0)} points</h2>
            <button type="button" onClick={() => setDay(null)} className="px-1.5 py-1.5 text-[13px] font-semibold text-brand-400 hover:underline">Close</button>
          </div>
          <History key={day} day={day} />
        </div>
      )}
    </section>
  );
}

/** The balance, and how far it is from each of the closest cash-out options. */
function Balance({ d }: { d: Data }) {
  // the next ones to reach first, then the ones already reached (highest first)
  const next = d.methods.filter((m) => m.need > d.balance);
  const reached = d.methods.filter((m) => m.need <= d.balance).reverse();
  const show = [...next, ...reached].slice(0, 2);
  return (
    <div className={`${card} flex flex-col`}>
      <div className="flex items-start justify-between gap-3">
        <h2 className="text-[14px]">Balance</h2>
        {reached.length > 0 && <Link href="/wallet#request" className="-my-2 py-2 text-[13px] font-semibold text-brand-400 hover:underline">Cash out</Link>}
      </div>
      <p className="mt-1.5 font-head text-[26px] font-bold leading-tight">{usd(Math.floor(Math.max(0, d.balance) / 10))}</p>
      <p className="text-[13px] text-gray-600">{num(d.balance)} points</p>
      {show.length ? (
        <ul className="mt-auto space-y-3 pt-4">
          {show.map((m) => {
            const ok = d.balance >= m.need;
            return (
              <li key={m.id}>
                <Link href={`/wallet?option=${m.id}`} className="group flex items-center gap-3">
                  <PayoutBadge name={m.name} logo={m.logo} className="!h-[30px] !w-[108px] shrink-0 !justify-start !border-0 !bg-transparent !px-0 [&_img]:!max-h-[26px]" />
                  <span className="min-w-0 flex-1">
                    <span className="flex justify-between gap-2 text-[13px]">
                      <span className="truncate group-hover:underline">{ok ? "Ready" : `${num(Math.ceil(m.need - d.balance))} to go`}</span>
                      <span className="text-gray-600">{num(m.need)}</span>
                    </span>
                    <span className="mt-1 block h-1.5 overflow-hidden rounded-full bg-deep">
                      <span className={`block h-full rounded-full ${ok ? "bg-emerald-400" : "bg-brand-500"}`} style={{ width: `${Math.max(0, Math.min(100, (d.balance / m.need) * 100))}%` }} />
                    </span>
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      ) : <p className="mt-auto pt-4 text-[13px] text-gray-600">Cash-out options are coming soon.</p>}
    </div>
  );
}

/** Points earned per day: one bar a day, the exact number on hover or focus. Pressing a bar opens that day's list. */
function Earned({ days, day, onDay }: { days: Data["days"]; day: string | null; onDay: (d: string | null) => void }) {
  const [span, setSpan] = useState<7 | 30>(7);
  const [on, setOn] = useState<number | null>(null);
  const list = days.slice(-span);
  const total = list.reduce((t, x) => t + x.points, 0);
  const back = list.reduce((t, x) => t + x.reversed, 0);
  const max = Math.max(...list.map((x) => x.points), 1);
  const picked = on !== null ? list[on] : null;
  return (
    <div className={`${card} flex flex-col`}>
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-[14px]">Earned</h2>
        <div className="flex gap-3 text-[13px]">
          {([7, 30] as const).map((n) => (
            <button key={n} type="button" aria-pressed={span === n} onClick={() => { setSpan(n); setOn(null); }} className={`-my-2 py-2 font-semibold ${span === n ? "text-ink underline decoration-brand-500 decoration-2 underline-offset-4" : "text-gray-600 hover:text-ink"}`}>{n} days</button>
          ))}
        </div>
      </div>
      <p className="mt-1.5 font-head text-[26px] font-bold leading-tight">{num(picked ? picked.points : total)} <span className="text-[14px] font-semibold">points</span></p>
      {/* always two lines, so the bars don't move under the mouse */}
      <p className="text-[13px] leading-[19px] text-gray-600">
        <span className="block truncate">{picked ? dayName(picked.day, { weekday: "long", month: "long", day: "numeric" }) : total ? `In the last ${span} days` : `Nothing in the last ${span} days yet`}</span>
        <span className="block truncate text-gray-500">{!picked && back ? `${num(back)} taken back by partners` : "Tap a bar to see that day"}</span>
      </p>
      <div className="mt-auto pt-4" onMouseLeave={() => setOn(null)}>
        <div className={`flex h-[64px] items-end border-b border-gray-300 ${span === 7 ? "gap-2" : "gap-0.5"}`}>
          {list.map((x, i) => (
            <button
              key={x.day} type="button" onMouseEnter={() => setOn(i)} onFocus={() => setOn(i)} onBlur={() => setOn(null)} onClick={() => onDay(day === x.day ? null : x.day)} aria-pressed={day === x.day}
              aria-label={`${dayName(x.day, { month: "long", day: "numeric" })}: ${num(x.points)} points`}
              className="flex h-full min-w-0 flex-1 items-end justify-center"
            >
              <span className={`block w-full max-w-[28px] rounded-t-[4px] ${on === i || day === x.day ? "bg-white" : "bg-emerald-400"}`} style={{ height: x.points > 0 ? `max(3px, ${(x.points / max) * 100}%)` : 0 }} />
            </button>
          ))}
        </div>
        <div aria-hidden className={`mt-1 flex text-[12px] text-gray-500 ${span === 7 ? "gap-2" : "justify-between"}`}>
          {span === 7 ? list.map((x) => <span key={x.day} className="flex-1 text-center">{dayName(x.day, { weekday: "short" })}</span>)
            : [list[0], list[list.length - 1]].map((x, i) => <span key={i}>{i ? "Today" : dayName(x.day, { month: "short", day: "numeric" })}</span>)}
        </div>
      </div>
    </div>
  );
}
