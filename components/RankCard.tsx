"use client";

import React, { useState } from "react";
import { api } from "@/lib/client";
import Medal from "./Medal";
import RankBar from "./RankBar";
import { useAuth } from "./providers/AuthProvider";
import { CHAT_TIER, RANKS, RANK_TOP, type Perks, type Rank, type Rate } from "@/lib/rank";

export type Claim = { points: number; open: boolean; claimed: boolean };

/** An offerwall that needs a rank. */
export type RankWall = { name: string; min_tier: number };

/** What a rank (1-3) gets, in words. */
function benefits(tier: number, p: Perks, walls: RankWall[], cardFees: number[] | null) {
  return [
    tier >= CHAT_TIER && "Use the chat",
    ...walls.filter((w) => tier >= w.min_tier).map((w) => `Open ${w.name}`),
    p.bonus[tier - 1] > 0 && `+${p.bonus[tier - 1]}% points on every credited offer`,
    cardFees && cardFees[tier] < cardFees[0] && (cardFees[tier] ? `Activate your game card for ${cardFees[tier].toLocaleString()} points` : "Activate your game card for free"),
    p.codes_from > 0 && tier >= p.codes_from && "Redeem bonus codes",
    tier >= p.preview_from && tier >= p.codes_from && "See new bonus codes early",
    p.sunday[tier - 1] > 0 && `${p.sunday[tier - 1].toLocaleString()} free points every Sunday`,
  ].filter(Boolean) as string[];
}

/** On Profile: the member's rank, a progress bar with a checkpoint for each rank, the rates behind it and the benefits. */
export default function RankCard({ rank, perks, walls, cardFees, claim }: { rank: Rank; perks: Perks; walls: RankWall[]; cardFees: number[] | null; claim: Claim }) {
  const now = RANKS[rank.tier - 1];
  const next = RANKS.find((r) => rank.score < r.at);
  return (
    <section aria-label="Your rank" className="p-4 fd-glass fd-violet md:p-5">
      <div className="flex items-center gap-3">
        <Medal color={now?.color ?? "#8D96AB"} className="h-9 w-9" />
        <div className="min-w-0 flex-1">
          <h2 className="text-[17px] leading-tight">{now ? `${now.name} rank` : "No rank yet"}</h2>
          <p className="text-[13px] text-gray-600">{next ? `${next.at - rank.score} more to ${next.name}` : "You reached the top rank"}</p>
        </div>
        <p className="font-head text-[20px] font-bold tabular-nums">{rank.score}<span className="text-[14px] font-semibold text-gray-600"> / {RANK_TOP}</span></p>
      </div>

      <RankBar score={rank.score} />

      <dl className="grid gap-x-6 gap-y-4 border-t border-line pt-4 sm:grid-cols-2 lg:grid-cols-4">
        <RateRow name="Credited rate" r={rank.credited} hint="+1% for each offer or survey you get credited for." />
        <RateRow name="Completion rate" r={rank.completion} hint="-1% when you go back before you're credited, +1% when you stay until you are." />
        <RateRow name="Quality rate" r={rank.quality} hint="-1% for each chargeback." />
        <div>
          <dt className="flex items-baseline justify-between gap-3 text-[13px] text-gray-700">Missing rate<span className="tabular-nums text-gray-600">{rank.missing.rate ? `-${rank.missing.rate}` : 0} pts</span></dt>
          <dd>
            <span className="font-head text-[20px] font-bold tabular-nums">{rank.missing.rate}%</span>
            <span aria-hidden className="mt-1 block h-1 overflow-hidden rounded-full bg-gray-100"><span className="block h-full rounded-full bg-brand-500" style={{ width: `${rank.missing.days ? (Math.min(rank.missing.rate, rank.missing.days) / rank.missing.days) * 100 : 0}%` }} /></span>
            <span className="mt-1.5 block text-[12px] leading-snug text-gray-600">+1% for each day without a credited offer. {rank.missing.days ? `Active ${rank.missing.active} of ${rank.missing.days} days.` : "Counts from tomorrow."}</span>
          </dd>
        </div>
      </dl>

      {claim.points > 0 && <SundayClaim claim={claim} />}

      <div className="mt-4 grid gap-x-6 gap-y-4 border-t border-line pt-4 md:grid-cols-3">
        {RANKS.map((r, i) => {
          const items = benefits(i + 1, perks, walls, cardFees);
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
      <span aria-hidden className="mt-1 block h-1 overflow-hidden rounded-full bg-gray-100"><span className="block h-full rounded-full bg-gold-note" style={{ width: `${(r.points / r.max) * 100}%` }} /></span>
      <span className="mt-1.5 block text-[12px] leading-snug text-gray-600">{hint}</span>
    </dd>
  </div>
);
