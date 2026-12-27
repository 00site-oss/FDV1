"use client";

import React, { useState } from "react";
import { api } from "@/lib/client";
import { useAuth } from "./providers/AuthProvider";
import { RANKS, type Perks, type Rank, type Rate } from "@/lib/rank";

const TOP = RANKS[RANKS.length - 1].at;

export type Claim = { points: number; open: boolean; claimed: boolean };

/** What a rank (1-3) gets, in words. */
function benefits(tier: number, p: Perks) {
  return [
    p.bonus[tier - 1] > 0 && `+${p.bonus[tier - 1]}% points on every credited offer`,
    p.codes_from > 0 && tier >= p.codes_from && "Redeem bonus codes",
    tier >= p.preview_from && tier >= p.codes_from && "See new bonus codes early",
    p.sunday[tier - 1] > 0 && `${p.sunday[tier - 1].toLocaleString()} free points every Sunday`,
  ].filter(Boolean) as string[];
}

/** On Profile: the member's rank, a progress bar with a checkpoint for each rank, the rates behind it and the benefits. */
export default function RankCard({ rank, perks, claim }: { rank: Rank; perks: Perks; claim: Claim }) {
  const now = RANKS[rank.tier - 1];
  const next = RANKS.find((r) => rank.score < r.at);
  return (
    <section aria-label="Your rank" className="rounded-[12px] border border-line bg-[#070B18]/80 p-4 md:p-5">
      <div className="flex items-center gap-3">
        <Medal color={now?.color ?? "#5B6C94"} className="h-9 w-9" />
        <div className="min-w-0 flex-1">
          <h2 className="text-[17px] leading-tight">{now ? `${now.name} rank` : "No rank yet"}</h2>
          <p className="text-[13px] text-gray-600">{next ? `${next.at - rank.score} more to ${next.name}` : "You reached the top rank"}</p>
        </div>
        <p className="font-head text-[20px] font-bold tabular-nums">{rank.score}<span className="text-[14px] font-semibold text-gray-600"> / {TOP}</span></p>
      </div>

      <div className="relative mx-3 mb-14 mt-5">
        {/* built like the bars of the rates: with role="progressbar" and only a gradient, the fill stayed empty in the owner's browser */}
        <span aria-hidden className="block h-2.5 overflow-hidden rounded-full bg-[#1B2947]">
          <span className="block h-full rounded-full bg-gold-note" style={{ width: `${Math.round((rank.score / TOP) * 100)}%`, backgroundImage: "linear-gradient(90deg, #D9172F, #E8CB85)" }} />
        </span>
        {RANKS.map((r) => {
          const done = rank.score >= r.at;
          return (
            <div key={r.name} className="absolute top-1/2 -translate-x-1/2" style={{ left: `${(r.at / TOP) * 100}%` }}>
              <span className="mx-auto -mt-3 flex h-6 w-6 items-center justify-center rounded-full border-2 bg-[#0A1328]" style={{ borderColor: done ? r.color : "#3B5184" }}>
                {done && <svg viewBox="0 0 24 24" aria-hidden className="h-3 w-3" fill="none" stroke={r.color} strokeWidth="3.6" strokeLinecap="round" strokeLinejoin="round"><path d="m5 12.500 4.500 4.500L19 7.500" /></svg>}
              </span>
              <span className={`absolute top-[17px] whitespace-nowrap text-[12px] leading-[1.3] ${r.at === TOP ? "right-0 text-right" : "left-1/2 -translate-x-1/2 text-center"}`}>
                <b className="block font-semibold" style={{ color: done ? r.color : undefined }}>{r.name}</b>
                <span className="text-gray-600">{r.at}</span>
              </span>
            </div>
          );
        })}
      </div>

      <dl className="grid gap-x-6 gap-y-4 border-t border-line pt-4 sm:grid-cols-2 lg:grid-cols-4">
        <RateRow name="Credited rate" r={rank.credited} hint="+1% for each offer or survey you get credited for." />
        <RateRow name="Completion rate" r={rank.completion} hint="-1% when you go back before you're credited, +1% when you stay until you are." />
        <RateRow name="Quality rate" r={rank.quality} hint="-1% for each chargeback." />
        <div>
          <dt className="flex items-baseline justify-between gap-3 text-[13px] text-gray-700">Missing rate<span className="tabular-nums text-gray-600">{rank.missing.rate ? `-${rank.missing.rate}` : 0} pts</span></dt>
          <dd>
            <span className="font-head text-[20px] font-bold tabular-nums">{rank.missing.rate}%</span>
            <span aria-hidden className="mt-1 block h-1 overflow-hidden rounded-full bg-[#1B2947]"><span className="block h-full rounded-full bg-brand-500" style={{ width: `${rank.missing.days ? (Math.min(rank.missing.rate, rank.missing.days) / rank.missing.days) * 100 : 0}%` }} /></span>
            <span className="mt-1.5 block text-[12px] leading-snug text-gray-600">+1% for each day without a credited offer. {rank.missing.days ? `Active ${rank.missing.active} of ${rank.missing.days} days.` : "Counts from tomorrow."}</span>
          </dd>
        </div>
      </dl>

      {claim.points > 0 && <SundayClaim claim={claim} />}

      <div className="mt-4 grid gap-x-6 gap-y-4 border-t border-line pt-4 md:grid-cols-3">
        {RANKS.map((r, i) => {
          const items = benefits(i + 1, perks);
          return (
            <div key={r.name}>
              <h3 className="text-[14px]" style={{ color: r.color }}>{r.name}{rank.tier === i + 1 && <span className="ml-2 font-sans text-[12px] font-normal text-gray-600">Your rank</span>}</h3>
              <ul className="mt-1 space-y-0.5 text-[13px] text-gray-700">{items.length ? items.map((t) => <li key={t}>{t}</li>) : <li>No benefits yet</li>}</ul>
            </div>
          );
        })}
      </div>
    </section>
  );
}

function SundayClaim({ claim }: { claim: Claim }) {
  const { refresh } = useAuth();
  const [state, setState] = useState(claim);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const take = async () => {
    setBusy(true);
    setErr("");
    try {
      await api("/api/rank/claim", { method: "POST" });
      setState({ ...state, open: false, claimed: true });
      refresh();
    } catch (e) {
      setErr((e as Error).message);
    } finally {
      setBusy(false);
    }
  };
  return (
    <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-4">
      <p><b className="block">{state.points.toLocaleString()} free points</b><span role="status" className="text-[13px] text-gray-600">{err || (state.claimed ? "Claimed. Come back next Sunday." : state.open ? "Ready to claim today." : "You can claim these every Sunday (US Pacific time).")}</span></p>
      <button type="button" disabled={!state.open || busy} onClick={take} className="fd-btn px-5 py-2 text-[14px] disabled:opacity-50">{state.claimed ? "Claimed" : "Claim"}</button>
    </div>
  );
}

const RateRow = ({ name, r, hint }: { name: string; r: Rate; hint: string }) => (
  <div>
    <dt className="flex items-baseline justify-between gap-3 text-[13px] text-gray-700">{name}<span className="tabular-nums text-gray-600">{r.points} / {r.max} pts</span></dt>
    <dd>
      <span className="font-head text-[20px] font-bold tabular-nums">{r.rate}%</span>
      <span aria-hidden className="mt-1 block h-1 overflow-hidden rounded-full bg-[#1B2947]"><span className="block h-full rounded-full bg-gold-note" style={{ width: `${(r.points / r.max) * 100}%` }} /></span>
      <span className="mt-1.5 block text-[12px] leading-snug text-gray-600">{hint}</span>
    </dd>
  </div>
);

const Medal = ({ color, className }: { color: string; className: string }) => (
  <svg viewBox="0 0 24 24" aria-hidden className={`shrink-0 ${className}`} fill="none" stroke={color} strokeWidth="1.7" strokeLinejoin="round" strokeLinecap="round">
    <path d="M12 2.500 20 5.500v6c0 5-3.400 8.400-8 10-4.600-1.600-8-5-8-10v-6z" fill={color} fillOpacity=".16" />
    <path d="m12 7.600 1.350 2.750 3.050.45-2.200 2.150.52 3.030L12 14.550l-2.720 1.430.52-3.030-2.200-2.150 3.050-.45z" fill={color} stroke="none" />
  </svg>
);
