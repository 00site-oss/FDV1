"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import AppShell from "@/components/AppShell";
import { useAuth } from "@/components/providers/AuthProvider";
import { api } from "@/lib/client";
import RankCard, { type Claim } from "@/components/RankCard";
import type { Perks, Rank } from "@/lib/rank";
import MemberRecords from "@/components/MemberRecords";
import Flag, { countryName } from "@/components/Flag";

type Profile = {
  user: { name: string | null; email: string; created_at: string | null; country: string };
  level: number;
  rank: Rank;
  perks: Perks;
  claim: Claim;
  earned: number;
  stats: { completed: number; cashedOut: number };
};

const pts = (n: number) => Math.floor(n).toLocaleString();
const usd = (n: number) => (Math.max(0, n) / 1000).toLocaleString("en-US", { style: "currency", currency: "USD", minimumFractionDigits: 2 });

export default function ProfilePage() {
  const [p, setP] = useState<Profile | null>(null);
  useEffect(() => { api<Profile>("/api/profile").then(setP).catch(() => {}); }, []);

  return (
    <AppShell>
      {!p ? <Skeleton /> : <Body p={p} />}
    </AppShell>
  );
}

function Body({ p }: { p: Profile }) {
  const router = useRouter();
  const { logout } = useAuth();
  const name = p.user.name || p.user.email.split("@")[0];
  const initial = name.trim().charAt(0).toUpperCase() || "?";
  const since = p.user.created_at ? new Date(p.user.created_at).toLocaleDateString("en-US", { month: "long", year: "numeric" }) : null;

  return (
    <div className="space-y-4">
      <section className="flex items-center gap-4 md:gap-6">
        <div aria-hidden className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-brand-600 font-head text-[25px] font-bold text-white">{initial}</div>
        <div className="min-w-0">
          <h1 className="break-words text-[22px] leading-tight">{name}</h1>
          <p className="mt-0.5 break-all text-[14px] text-gray-700">{p.user.email}</p>
          <p className="mt-1 flex flex-wrap items-center gap-x-5 gap-y-1 text-[14px] text-gray-700">
            <span title="From points earned">Level {p.level}</span>
            <span className="inline-flex items-center gap-2">
              {p.user.country ? <><Flag code={p.user.country} className="h-3.5 w-[21px]" /> {countryName(p.user.country)}</> : "Country not detected yet"}
            </span>
            {since && <span>Member since {since}</span>}
          </p>
        </div>
      </section>

      <RankCard rank={p.rank} perks={p.perks} claim={p.claim} />

      <dl className="divide-y divide-line border-y border-line">
        <Row k="Points earned" v={pts(p.earned)} />
        <Row k="Surveys and offers completed" v={p.stats.completed.toLocaleString()} />
        <Row k="Cashed out" v={usd(p.stats.cashedOut)} />
      </dl>

      <MemberRecords />

      <button type="button" onClick={async () => { await logout(); router.push("/"); }} className="fd-btn-line w-full py-2.5 text-[15px] md:hidden">Log out</button>
    </div>
  );
}

const Row = ({ k, v }: { k: string; v: string }) => (
  <div className="flex items-baseline justify-between gap-4 py-2.5">
    <dt className="text-gray-700">{k}</dt>
    <dd className="font-semibold tabular-nums">{v}</dd>
  </div>
);

function Skeleton() {
  return (
    <div className="space-y-4" aria-label="Loading">
      {[56, 250, 130].map((h, i) => (
        <div key={i} className={"animate-pulse bg-panel-dark"} style={{ height: h }} />
      ))}
    </div>
  );
}

