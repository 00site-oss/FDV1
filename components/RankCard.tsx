"use client";

import React, { useState } from "react";
import { api } from "@/lib/client";
import Medal from "./Medal";
import { useAuth } from "./providers/AuthProvider";
import { RANKS, RANK_TOP, type Perks, type Rank } from "@/lib/rank";

export type Covers = Record<"chargeback" | "day", { left: number; open: number }>;
export type Claim = { points: number; open: boolean; claimed: boolean };

/** An offerwall that needs a rank. */
export type RankWall = { name: string; min_tier: number };

/** What a rank (1-3) gets, in words. */
function benefits(tier: number, p: Perks, walls: RankWall[]) {
  const i = tier - 1;
  const big = p.big.toLocaleString();
  return [
    p.bonus[i] > 0 && `${1 + p.bonus[i] / 100}x points`,
    p.wait > 0 && "Instant credit on every survey and offer",
    p.wait_big > 0 && `Instant priority on offers over ${big}`,
    p.tokens[i] > 0 && `${p.tokens[i]} chargeback token${p.tokens[i] === 1 ? "" : "s"}, one time`,
    p.days[i] > 0 && `Cover ${p.days[i]} missed day${p.days[i] === 1 ? "" : "s"}, one time`,
    ...walls.filter((w) => tier >= w.min_tier).map((w) => `Open ${w.name}`),
    p.codes_from > 0 && tier >= p.codes_from && "Redeem bonus codes",
    tier >= p.preview_from && tier >= p.codes_from && "See new bonus codes early",
    p.sunday[i] > 0 && `${p.sunday[i].toLocaleString()} free points every Sunday`,
  ].filter(Boolean) as string[];
}

/** On Account: the member's rank, how far the next one is and what it gives. How the score is made up and every rank are folded away. */
export default function RankCard({ rank, perks, walls, claim, covers, reload }: { rank: Rank; perks: Perks; walls: RankWall[]; claim: Claim; covers: Covers; reload: () => Promise<void> }) {
  const now = RANKS[rank.tier - 1];
  const next = RANKS.find((r) => rank.score < r.at);
  const list = (tier: number) => benefits(tier, perks, walls);
  const gains = next ? list(RANKS.indexOf(next) + 1).filter((t) => !now || !list(rank.tier).includes(t)) : list(rank.tier);
  return (
    <section aria-label="Your rank" className="fd-panel p-4">
      <div className="flex items-center gap-3">
        <Medal color={now?.color ?? "#7C8DB8"} className="h-8 w-8" />
        <div className="min-w-0 flex-1">
          <h2 className="text-[17px] leading-tight">{now ? `${now.name} rank` : "No rank yet"}</h2>
          <p className="text-[13px] text-gray-600">{next ? `${next.at - rank.score} more to ${next.name}` : "You reached the top rank"}</p>
        </div>
        <p className="font-head text-[18px] font-bold tabular-nums">{rank.score}<span className="text-[13px] font-semibold text-gray-500">/{next?.at ?? RANK_TOP}</span></p>
      </div>
      <span aria-hidden className="mt-3 block h-2 overflow-hidden rounded-full bg-deep"><span className="block h-full rounded-full bg-gold" style={{ width: `${Math.min(100, (rank.score / (next?.at ?? RANK_TOP)) * 100)}%` }} /></span>

      {gains.length > 0 && (
        <div className="mt-3">
          <p className="text-[12px] text-gray-500">{next ? `${next.name} adds` : "You get"}</p>
          <ul className="mt-1.5 flex flex-wrap gap-1.5">{gains.map((t) => <li key={t} className="rounded-full bg-deep px-3 py-1 text-[13px]">{t}</li>)}</ul>
        </div>
      )}

      {claim.points > 0 && <SundayClaim claim={claim} />}
      <Cover kind="chargeback" c={covers.chargeback} reload={reload} />
      <Cover kind="day" c={covers.day} reload={reload} />

      <details className="group mt-3">
        <summary className="flex cursor-pointer list-none items-center gap-1 py-1 text-[13px] font-semibold text-brand-400 hover:underline [&::-webkit-details-marker]:hidden">
          How your score works
          <svg viewBox="0 0 24 24" aria-hidden className="h-4 w-4 transition-transform group-open:rotate-180" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M6 9l6 6 6-6" /></svg>
        </summary>
        <ul className="mt-1 divide-y divide-line">
          <Part name="Offers credited" hint="+1 for each survey or offer" points={`${rank.credited.points}/${rank.credited.max}`} />
          <Part name="Completion" hint="-1 when you leave before you're credited, +1 when you stay" points={`${rank.completion.points}/${rank.completion.max}`} />
          <Part name="Quality" hint="-1 for each chargeback" points={`${rank.quality.points}/${rank.quality.max}`} />
          <Part name="Days missed" hint={`-1 for each day without a credited offer. ${rank.missing.days ? `Active ${rank.missing.active} of ${rank.missing.days} days.` : "Counts from tomorrow."}`} points={rank.missing.rate ? `-${rank.missing.rate}` : "0"} />
        </ul>
        <dl className="mt-3 space-y-2 border-t border-line pt-3 text-[13px]">
          {RANKS.map((r, i) => (
            <div key={r.name} className="flex gap-3">
              <dt className="w-[88px] shrink-0 font-semibold" style={{ color: r.color }}>{r.name} {r.at}</dt>
              <dd className="text-gray-700">{list(i + 1).join(". ") || "No benefits yet"}</dd>
            </div>
          ))}
        </dl>
      </details>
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
    <div className="mt-3 flex items-center justify-between gap-3 border-t border-line pt-3">
      <p><b className="block">{state.points.toLocaleString()} free points</b><span role="status" className="text-[13px] text-gray-600">{err || (state.claimed ? "Claimed. Come back next Sunday." : state.open ? "Ready to claim today." : "Every Sunday, US Pacific time.")}</span></p>
      <button type="button" disabled={!state.open || busy} onClick={take} className="fd-btn px-5 py-2 text-[14px] disabled:opacity-50">{state.claimed ? "Claimed" : "Claim"}</button>
    </div>
  );
}

const COVER = {
  chargeback: { name: "chargeback token", hint: "Keeps one chargeback from counting for your rank. The points stay taken back.", none: "No chargebacks to cover.", ask: "Use a token on one chargeback? You don't get it back.", button: "Use token" },
  day: { name: "missed day", hint: "Covers one day without a credited offer.", none: "No missed days to cover.", ask: "Cover one missed day? You don't get it back.", button: "Cover a day" },
};
/** One-time covers the member still has. */
function Cover({ kind, c, reload }: { kind: keyof typeof COVER; c: Covers["day"]; reload: () => Promise<void> }) {
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const t = COVER[kind];
  if (!c.left) return null;
  const use = async () => {
    if (!confirm(t.ask)) return;
    setBusy(true);
    setErr("");
    try { await api("/api/rank/cover", { body: { kind } }); await reload(); } catch (e) { setErr((e as Error).message); } finally { setBusy(false); }
  };
  return (
    <div className="mt-3 flex items-center justify-between gap-3 border-t border-line pt-3">
      <p><b className="block">{c.left} {t.name}{c.left === 1 ? "" : "s"}{kind === "day" && " to cover"}</b><span role="status" className="text-[13px] text-gray-600">{err || (c.open ? t.hint : t.none)}</span></p>
      <button type="button" disabled={!c.open || busy} onClick={use} className="fd-btn-line shrink-0 px-4 py-1.5 text-[13px] disabled:opacity-40">{t.button}</button>
    </div>
  );
}

/** One part of the score. */
const Part = ({ name, hint, points }: { name: string; hint: string; points: string }) => (
  <li className="flex items-center justify-between gap-4 py-2">
    <span><b className="block font-semibold">{name}</b><span className="text-[12px] text-gray-500">{hint}</span></span>
    <span className="shrink-0 font-semibold tabular-nums">{points}</span>
  </li>
);
