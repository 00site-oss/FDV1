"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import AppShell from "@/components/AppShell";
import { useAuth } from "@/components/providers/AuthProvider";
import { api } from "@/lib/client";
import RankCard, { type Claim, type RankWall } from "@/components/RankCard";
import type { Perks, Rank } from "@/lib/rank";
import { Switch } from "@/components/admin/ui";
import MemberRecords from "@/components/MemberRecords";
import Flag, { countryName } from "@/components/Flag";

type Profile = {
  user: { name: string | null; email: string; created_at: string | null; country: string };
  hidden: boolean;
  rank: Rank;
  perks: Perks;
  walls: RankWall[];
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
    <div className="-m-3 md:-m-4">
      <section className="flex items-center gap-3 px-3 py-3 md:gap-4 md:px-4">
        <div aria-hidden className="flex h-12 w-12 shrink-0 items-center justify-center gl-orange rounded-full border-2 border-[#C9D8EA] font-head text-[25px] font-bold">{initial}</div>
        <div className="min-w-0">
          <h1 className="break-words text-[22px] leading-tight">{name}</h1>
          <p className="mt-0.5 break-all text-[14px] text-gray-700">{p.user.email}</p>
          <p className="mt-1 flex flex-wrap items-center gap-x-5 gap-y-1 text-[14px] text-gray-700">
            <span className="inline-flex items-center gap-2">
              {p.user.country ? <><Flag code={p.user.country} className="h-3.5 w-[21px]" /> {countryName(p.user.country)}</> : "Country not detected yet"}
            </span>
            {since && <span>Member since {since}</span>}
          </p>
        </div>
      </section>

      {/* wide screens: the rank on the left, everything else beside it */}
      <div className="xl:grid xl:grid-cols-[3fr_2fr]">
      <RankCard rank={p.rank} perks={p.perks} walls={p.walls} claim={p.claim} />

      <div className="min-w-0 xl:-ml-px xl:border-l xl:border-t xl:border-[#A5C2DF]/70">
      <div className="border-b border-[#A5C2DF]/70 bg-deep">
        <dl className="divide-y divide-line">
          <Row k="Points earned" v={pts(p.earned)} />
          <Row k="Surveys and offers completed" v={p.stats.completed.toLocaleString()} />
          <Row k="Cashed out" v={usd(p.stats.cashedOut)} />
        </dl>
        <HideProfile start={p.hidden} />
      </div>

      <MemberRecords />
      </div>
      </div>

      <button type="button" onClick={async () => { await logout(); router.push("/"); }} className="fd-btn-line m-3 w-[calc(100%-24px)] py-2 text-[15px] md:hidden">Log out</button>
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
    <div className="flex items-center justify-between gap-4 border-t-2 border-seam/70 px-3 py-2 md:px-4">
      <div>
        <p className="font-semibold">Hide my profile</p>
        <p className="text-[13px] text-gray-600">The LIVE line shows only the first letter of your name, and other members can&apos;t open your stats in chat. Your name still shows next to your own chat messages.</p>
        {err && <p role="alert" className="text-[13px] text-[#FFB3BA]">{err}</p>}
      </div>
      <Switch on={on} name="Hide my profile" onChange={change} />
    </div>
  );
}

const Row = ({ k, v }: { k: string; v: string }) => (
  <div className="flex items-baseline justify-between gap-4 px-3 py-1.5 md:px-4">
    <dt className="text-gray-700">{k}</dt>
    <dd className="font-semibold tabular-nums">{v}</dd>
  </div>
);

function Skeleton() {
  return (
    <div className="space-y-4" aria-label="Loading">
      {[56, 250, 130].map((h, i) => (
        <div key={i} className={"animate-pulse rounded-[4px] bg-panel-dark"} style={{ height: h }} />
      ))}
    </div>
  );
}

