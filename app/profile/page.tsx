"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import AppShell from "@/components/AppShell";
import { useAuth } from "@/components/providers/AuthProvider";
import { api } from "@/lib/client";
import Goal from "@/components/Goal";
import History from "@/components/History";
import Flag, { countryName } from "@/components/Flag";

type Profile = {
  user: { name: string | null; email: string; created_at: string | null; country: string };
  level: number;
  balance: number;
  earned: number;
  chatUnlock: number;
  minCashout: number;
  stats: { completed: number; bonus: number; cashedOut: number };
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

      <section className="grid gap-2.5 sm:grid-cols-2">
        <Goal label="Cash out" have={p.balance} need={p.minCashout} done="You can cash out now" todo={(n) => `${n} more points to cash out`} href="/wallet" />
        <Goal label="Chat" have={p.earned} need={p.chatUnlock} done="Chat is unlocked" todo={(n) => `Earn ${n} more points to unlock chat`} href="/chat" />
      </section>

      <dl className="grid grid-cols-2 gap-2.5 lg:grid-cols-4">
        <Figure k="Points earned" v={pts(p.earned)} tone="bg-[#1B777C]" />
        <Figure k="Completed" v={p.stats.completed.toLocaleString()} tone="bg-brand-600" />
        <Figure k="Bonus points" v={pts(p.stats.bonus)} tone="bg-[#5A1F6B]" />
        <Figure k="Cashed out" v={usd(p.stats.cashedOut)} tone="bg-mint-note text-mint-ink" />
      </dl>

      <section>
        <div className="flex items-baseline justify-between gap-3">
          <h2 className="text-[16px]">Latest activity</h2>
          <Link href="/wallet#history" className="py-1.5 text-[13px] font-semibold text-brand-400 hover:underline">See all history</Link>
        </div>
        <History limit={6} />
      </section>

      <button type="button" onClick={async () => { await logout(); router.push("/"); }} className="fd-btn-line w-full py-2.5 text-[15px] md:hidden">Log out</button>
    </div>
  );
}

function Figure({ k, v, tone }: { k: string; v: string; tone: string }) {
  return (
    <div className={`flex flex-col-reverse justify-end px-3.5 py-3 ${tone}`}>
      <dt>{k}</dt>
      <dd className="font-head text-[22px] font-bold leading-tight">{v}</dd>
    </div>
  );
}

function Skeleton() {
  return (
    <div className="space-y-4" aria-label="Loading">
      {[56, 70, 60, 180].map((h, i) => (
        <div key={i} className={"animate-pulse bg-panel-dark"} style={{ height: h }} />
      ))}
    </div>
  );
}

