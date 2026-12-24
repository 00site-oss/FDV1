"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import AppShell from "@/components/AppShell";
import { useAuth } from "@/components/providers/AuthProvider";
import { api } from "@/lib/client";
import Goal from "@/components/Goal";
import Flag, { countryName } from "@/components/Flag";

type Entry = { id: number; kind: string; reason: string; delta: number; created_at: string };
type Profile = {
  user: { name: string | null; email: string; created_at: string | null; country: string };
  level: number;
  balance: number;
  earned: number;
  chatUnlock: number;
  minCashout: number;
  stats: { completed: number; bonus: number; cashedOut: number };
  activity: Entry[];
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
      <section className="flex flex-wrap items-center gap-x-6 gap-y-4">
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

      {/* activity */}
      <section>
        <h2 className="text-[17px] leading-tight">Activity</h2>
        {p.activity.length === 0 ? (
          <div className="mt-3 bg-panel-dark px-4 py-5">
            <p className="text-[16px] font-bold">No activity yet</p>
            <p className="mt-1 text-[14px] text-gray-700">Points you earn, bonus codes and cash-outs will show here.</p>
            <Link href="/home" className="fd-btn mt-4 inline-block px-5 py-2 text-[14px]">Start earning</Link>
          </div>
        ) : (
          <ul className="mt-2 divide-y divide-line border-y border-line">
            {p.activity.map((e) => {
              const m = KIND[e.kind] ?? KIND.admin;
              return (
                <li key={e.id} className="flex items-center gap-3 py-2">
                  <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${m.tone}`}>
                    <Ico d={m.icon} className="h-4 w-4" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[15px] font-semibold">{e.reason || m.label}</span>
                    <span className="block text-[14px] text-gray-500">
                      {m.label}, {new Date(e.created_at).toLocaleDateString(undefined, { month: "short", day: "numeric" })},{" "}
                      {new Date(e.created_at).toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" })}
                    </span>
                  </span>
                  <span className={`shrink-0 text-[16px] font-bold ${e.delta >= 0 ? "text-emerald-400" : "text-red-400"}`}>
                    {e.delta >= 0 ? "+" : "−"}{pts(Math.abs(e.delta))}
                  </span>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <button type="button" onClick={async () => { await logout(); router.push("/"); }} className="fd-btn-line w-full py-2.5 text-[15px] md:hidden">Log out</button>
    </div>
  );
}

const KIND: Record<string, { label: string; icon: string; tone: string }> = {
  offer: { label: "Earned", icon: "M5 12.5l4.5 4.5L19 7.5", tone: "bg-pine-card text-mint" },
  reversal: { label: "Reversed", icon: "M9 14l-5-5 5-5M4 9h11a5 5 0 0 1 0 10h-3", tone: "bg-red-500/15 text-red-400" },
  withdrawal: { label: "Cash out", icon: "M3 7h18v12H3zM16 13h2M3 7l3-3h12l3 3", tone: "bg-brand-500/15 text-brand-400" },
  refund: { label: "Refund", icon: "M15 14l5-5-5-5M20 9H9a5 5 0 0 0 0 10h3", tone: "bg-pine-card text-mint" },
  bonus: { label: "Bonus code", icon: "M4 11h16v9H4zM3 7h18v4H3zM12 7v13M12 7c-1.5-3-5-3-5-1s3 1 5 1c2 0 5 1 5-1s-3.5-2-5 1", tone: "bg-amber-500/15 text-amber-400" },
  game: { label: "Game win", icon: "M3 5h18v14H3zM3 9.7h18M3 14.3h18M9 5v14M15 5v14", tone: "bg-amber-500/15 text-amber-400" },
  admin: { label: "Adjustment", icon: "M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z", tone: "bg-gray-100 text-gray-700" },
};

function Figure({ k, v, tone }: { k: string; v: string; tone: string }) {
  return (
    <div className={`flex flex-col-reverse justify-end px-3.5 py-3 ${tone}`}>
      <dt>{k}</dt>
      <dd className="font-head text-[22px] font-bold leading-tight">{v}</dd>
    </div>
  );
}

function Ico({ d, className = "h-4 w-4" }: { d: string; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d={d} />
    </svg>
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

