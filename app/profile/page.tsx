"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import AppShell from "@/components/AppShell";
import { useAuth } from "@/components/providers/AuthProvider";
import { api } from "@/lib/client";
import RankCard, { type Claim, type Covers, type RankWall } from "@/components/RankCard";
import type { Perks, Rank } from "@/lib/rank";
import { Switch } from "@/components/admin/ui";
import MemberRecords from "@/components/MemberRecords";
import Flag from "@/components/Flag";

type Profile = {
  user: { name: string | null; email: string; created_at: string | null; country: string };
  hidden: boolean;
  rank: Rank;
  perks: Perks;
  walls: RankWall[];
  claim: Claim;
  covers: Covers;
  waiting: number;
  earned: number;
  stats: { completed: number; cashedOut: number };
};

const pts = (n: number) => Math.floor(n).toLocaleString();
const usd = (n: number) => (Math.max(0, n) / 1000).toLocaleString("en-US", { style: "currency", currency: "USD", minimumFractionDigits: 2 });

export default function ProfilePage() {
  const [p, setP] = useState<Profile | null>(null);
  const load = useCallback(async () => setP(await api<Profile>("/api/profile")), []);
  useEffect(() => { load().catch(() => {}); }, [load]);

  return (
    <AppShell open>
      {!p ? <Skeleton /> : <Body p={p} reload={load} />}
    </AppShell>
  );
}

/** Account: balance first, then the rank, the history and one setting. */
function Body({ p, reload }: { p: Profile; reload: () => Promise<void> }) {
  const { points, waits } = useAuth();
  const name = p.user.name || p.user.email.split("@")[0];
  const since = p.user.created_at ? new Date(p.user.created_at).toLocaleDateString("en-US", { month: "short", year: "numeric" }) : null;

  return (
    <div className="mx-auto flex w-full max-w-[640px] flex-col gap-3">
      <section className="fd-panel p-4">
        <div className="flex items-center gap-3">
          <span aria-hidden className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-brand-600 font-head text-[19px] font-bold text-[#E6EDFF]">{name.trim().charAt(0).toUpperCase() || "?"}</span>
          <div className="min-w-0">
            <h1 className="flex items-center gap-2 text-[18px] leading-tight"><span className="truncate">{name}</span>{p.user.country && <Flag code={p.user.country} className="h-3 w-[18px]" />}</h1>
            <p className="truncate text-[13px] text-gray-500">{p.user.email}{since && `, since ${since}`}</p>
          </div>
        </div>
        <div className="mt-4 flex items-center justify-between gap-4">
          <p><span className="block text-[13px] text-gray-500">Balance</span><b className="font-head text-[28px] leading-tight text-gold">{pts(points)}</b> <span className="text-gray-600">points, {usd(points)}</span></p>
          <Link href="/wallet.cgi" className="fd-btn shrink-0 px-5 py-2.5 text-[15px]">Cash out</Link>
        </div>
        {waits && <p className="mt-2 text-[13px] text-gray-600">{p.waiting > 0 && <b className="text-amber-300">{pts(p.waiting)} points on the way. </b>}Without a rank, points arrive after {waits}. They come right away from Silver on.</p>}
        <dl className="mt-4 grid grid-cols-3 gap-2 border-t border-line pt-3">
          <Stat k="Earned" v={pts(p.earned)} />
          <Stat k="Completed" v={p.stats.completed.toLocaleString()} />
          <Stat k="Cashed out" v={usd(p.stats.cashedOut)} />
        </dl>
      </section>

      <RankCard rank={p.rank} perks={p.perks} walls={p.walls} claim={p.claim} covers={p.covers} reload={reload} />
      <MemberRecords />
      <HideProfile start={p.hidden} />
    </div>
  );
}

/** Other members then see a short name in the LIVE line and no stats card in chat. */
function HideProfile({ start }: { start: boolean }) {
  const [on, setOn] = useState(start);
  const [err, setErr] = useState("");
  const change = async (v: boolean) => {
    setOn(v);
    setErr("");
    try { await api("/api/profile", { method: "PATCH", body: { hidden: v } }); } catch (e) { setOn(!v); setErr((e as Error).message); }
  };
  return (
    <div className="fd-panel flex items-center justify-between gap-4 px-4 py-3">
      <div>
        <p className="font-semibold">Hide my profile</p>
        <p className="text-[13px] text-gray-600">Others see only your first letter in LIVE and can&apos;t open your stats.</p>
        {err && <p role="alert" className="text-[13px] text-red-300">{err}</p>}
      </div>
      <Switch on={on} name="Hide my profile" onChange={change} />
    </div>
  );
}

const Stat = ({ k, v }: { k: string; v: string }) => (
  <div><dt className="text-[12px] text-gray-500">{k}</dt><dd className="text-[16px] font-semibold tabular-nums">{v}</dd></div>
);

function Skeleton() {
  return (
    <div className="mx-auto flex w-full max-w-[640px] flex-col gap-3" aria-label="Loading">
      {[196, 170, 260].map((h) => <div key={h} className="fd-panel animate-pulse" style={{ height: h }} />)}
    </div>
  );
}
