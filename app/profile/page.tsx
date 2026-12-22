"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import AppShell from "@/components/AppShell";
import { api } from "@/lib/client";
import Flag, { countryName } from "@/components/Flag";
import { COUNTRY_CODES } from "@/lib/countryCodes";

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
    <AppShell title="Profile">
      {!p ? <Skeleton /> : <Body p={p} onCountry={(country) => setP({ ...p, user: { ...p.user, country } })} />}
    </AppShell>
  );
}

function Body({ p, onCountry }: { p: Profile; onCountry: (c: string) => void }) {
  const name = p.user.name || p.user.email.split("@")[0];
  const initial = name.trim().charAt(0).toUpperCase() || "?";
  const since = p.user.created_at ? new Date(p.user.created_at).toLocaleDateString("en-US", { month: "long", year: "numeric" }) : null;

  return (
    <div className="space-y-4">
      {/* who + balance */}
      <section className={`${glass} relative overflow-hidden`}>
        <div aria-hidden className="pointer-events-none absolute -left-20 -top-24 h-64 w-64 rounded-full bg-[#c0283a]/25 blur-[70px]" />
        <div aria-hidden className="pointer-events-none absolute -right-20 -top-24 h-64 w-64 rounded-full bg-[#2bb3ba]/20 blur-[70px]" />

        <div className="relative flex items-center gap-4 p-5">
          <div className="rounded-full bg-gradient-to-br from-[#e5384a] to-[#2bb3ba] p-[2px] shadow-[0_4px_18px_rgba(0,0,0,.4)]">
            <div className="flex h-16 w-16 items-center justify-center rounded-full bg-[#141a20] text-2xl font-extrabold text-ink">{initial}</div>
          </div>
          <div className="min-w-0">
            <p className="flex min-w-0 items-center gap-2">
              <span className="truncate text-xl font-extrabold text-ink">{name}</span>
              <Flag code={p.user.country} className="h-4 w-6" />
              <span title="Level, from points earned" className="rounded-[5px] border border-white/10 bg-white/[0.06] px-1.5 py-px text-[11px] font-bold text-gray-600">Lv {p.level}</span>
            </p>
            <p className="truncate text-sm text-gray-400">{p.user.email}</p>
            {since && <p className="mt-0.5 text-xs text-gray-500">Member since {since}</p>}
            <CountryPicker value={p.user.country} onSaved={onCountry} />
          </div>
        </div>

        <div className="relative mx-5 mb-5 rounded-xl border border-white/10 bg-black/25 p-4">
          <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-gray-500">Balance</p>
          <div className="mt-1 flex flex-wrap items-baseline gap-x-3">
            <span className="flex items-center gap-2 text-4xl font-extrabold tracking-tight text-ink">
              <Coin />
              {pts(p.balance)}
              <span className="text-lg font-bold text-gray-400">pts</span>
            </span>
            <span className="text-base font-semibold text-brand-300">≈ {usd(p.balance)}</span>
          </div>
          <div className="mt-4 grid grid-cols-2 gap-2.5">
            <Link href="/home" className="fd-btn flex items-center justify-center gap-2 rounded-lg py-2.5 text-sm font-bold">
              <Ico d="M12 5v14M5 12h14" /> Earn points
            </Link>
            <Link href="/wallet" className="flex items-center justify-center gap-2 rounded-lg border border-white/15 bg-white/[0.06] py-2.5 text-sm font-bold text-ink hover:bg-white/10">
              <Ico d="M3 7h18v12H3zM16 13h2M3 7l3-3h12l3 3" /> Cash out
            </Link>
          </div>
        </div>
      </section>

      {/* goals */}
      <section className="grid gap-4 sm:grid-cols-2">
        <Goal
          title="Cash out"
          have={p.balance}
          need={p.minCashout}
          doneText="You can cash out now"
          doneHref="/wallet"
          color="from-[#2bb3ba] to-[#66d2d8]"
          icon="M3 7h18v12H3zM16 13h2M3 7l3-3h12l3 3"
        />
        <Goal
          title="Chat"
          have={p.earned}
          need={p.chatUnlock}
          doneText="Chat is unlocked"
          doneHref="/chat"
          color="from-[#e5384a] to-[#ff8a7a]"
          icon="M4 5h16v11H8l-4 4z"
          note="Points from surveys and offers count"
        />
      </section>

      {/* numbers */}
      <section className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Tile k="Lifetime earned" v={`${pts(p.earned)} pts`} />
        <Tile k="Completed" v={p.stats.completed.toLocaleString()} />
        <Tile k="Bonus points" v={`${pts(p.stats.bonus)} pts`} />
        <Tile k="Cashed out" v={usd(p.stats.cashedOut)} />
      </section>

      {/* activity */}
      <section className={`${glass} p-5`}>
        <h2 className="text-lg font-extrabold text-ink">Activity</h2>
        {p.activity.length === 0 ? (
          <div className="mt-4 flex flex-col items-center rounded-xl border border-dashed border-white/15 px-4 py-8 text-center">
            <span className="flex h-12 w-12 items-center justify-center rounded-full bg-brand-500/15 text-brand-400">
              <Ico d="M12 8v4l3 2M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18z" className="h-6 w-6" />
            </span>
            <p className="mt-3 font-semibold text-ink">No activity yet</p>
            <p className="mt-0.5 text-sm text-gray-500">Points you earn, bonus codes and cash-outs will show here.</p>
            <Link href="/home" className="mt-4 text-sm font-bold text-brand-400 hover:underline">Start earning →</Link>
          </div>
        ) : (
          <ul className="mt-3 divide-y divide-white/[0.07]">
            {p.activity.map((e) => {
              const m = KIND[e.kind] ?? KIND.admin;
              return (
                <li key={e.id} className="flex items-center gap-3 py-3">
                  <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full ${m.tone}`}>
                    <Ico d={m.icon} className="h-5 w-5" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-semibold text-ink">{e.reason || m.label}</span>
                    <span className="block text-xs text-gray-500">
                      {m.label} · {new Date(e.created_at).toLocaleDateString(undefined, { month: "short", day: "numeric" })},{" "}
                      {new Date(e.created_at).toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" })}
                    </span>
                  </span>
                  <span className={`shrink-0 text-sm font-extrabold ${e.delta >= 0 ? "text-emerald-400" : "text-red-400"}`}>
                    {e.delta >= 0 ? "+" : "−"}{pts(Math.abs(e.delta))}
                  </span>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}

const glass = "rounded-2xl border border-white/10 bg-white/[0.04] shadow-[0_10px_30px_rgba(0,0,0,.3)] backdrop-blur-md";

const KIND: Record<string, { label: string; icon: string; tone: string }> = {
  offer: { label: "Earned", icon: "M5 12.5l4.5 4.5L19 7.5", tone: "bg-emerald-500/15 text-emerald-400" },
  reversal: { label: "Reversed", icon: "M9 14l-5-5 5-5M4 9h11a5 5 0 0 1 0 10h-3", tone: "bg-red-500/15 text-red-400" },
  withdrawal: { label: "Cash out", icon: "M3 7h18v12H3zM16 13h2M3 7l3-3h12l3 3", tone: "bg-brand-500/15 text-brand-400" },
  refund: { label: "Refund", icon: "M15 14l5-5-5-5M20 9H9a5 5 0 0 0 0 10h3", tone: "bg-sky-500/15 text-sky-400" },
  bonus: { label: "Bonus code", icon: "M4 11h16v9H4zM3 7h18v4H3zM12 7v13M12 7c-1.5-3-5-3-5-1s3 1 5 1c2 0 5 1 5-1s-3.5-2-5 1", tone: "bg-amber-500/15 text-amber-400" },
  admin: { label: "Adjustment", icon: "M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z", tone: "bg-white/10 text-gray-600" },
};

function Goal({
  title, have, need, doneText, doneHref, color, icon, note,
}: { title: string; have: number; need: number; doneText: string; doneHref: string; color: string; icon: string; note?: string }) {
  const done = have >= need;
  const pct = Math.max(0, Math.min(100, (have / need) * 100));
  return (
    <div className={`${glass} p-5`}>
      <div className="flex items-center justify-between">
        <span className="flex items-center gap-2 font-bold text-ink">
          <Ico d={icon} className="h-5 w-5 text-gray-400" /> {title}
        </span>
        {done ? (
          <span className="rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-xs font-bold text-emerald-400">Ready</span>
        ) : (
          <span className="text-xs font-semibold text-gray-500">{Math.round(pct)}%</span>
        )}
      </div>
      <div className="mt-3 h-2.5 overflow-hidden rounded-full bg-white/[0.08]">
        <div className={`h-full rounded-full bg-gradient-to-r ${color} transition-[width] duration-700`} style={{ width: `${Math.max(pct, done ? 100 : 2)}%` }} />
      </div>
      {done ? (
        <Link href={doneHref} className="mt-2.5 inline-block text-sm font-bold text-emerald-400 hover:underline">{doneText} →</Link>
      ) : (
        <p className="mt-2.5 text-sm text-gray-400">
          <b className="text-ink">{pts(need - have)} pts</b> to go · {pts(Math.max(0, have))} / {pts(need)}
        </p>
      )}
      {note && !done && <p className="mt-1 text-xs text-gray-500">{note}</p>}
    </div>
  );
}

function Tile({ k, v }: { k: string; v: string }) {
  return (
    <div className={`${glass} px-4 py-3.5`}>
      <p className="text-[11px] font-bold uppercase tracking-wide text-gray-500">{k}</p>
      <p className="mt-1 text-lg font-extrabold text-ink">{v}</p>
    </div>
  );
}

function Coin() {
  return (
    <span aria-hidden className="inline-block h-7 w-7 rounded-full bg-gradient-to-br from-[#ffe08a] to-[#e0a520] shadow-[inset_0_-2px_0_rgba(0,0,0,.25),0_0_12px_rgba(255,200,80,.35)]" />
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
    <div className="space-y-4">
      {[180, 110, 80, 220].map((h, i) => (
        <div key={i} className={`${glass} animate-pulse`} style={{ height: h }} />
      ))}
    </div>
  );
}

function CountryPicker({ value, onSaved }: { value: string; onSaved: (c: string) => void }) {
  const [err, setErr] = useState("");
  const list = React.useMemo(
    () => COUNTRY_CODES.map((c) => ({ c, n: countryName(c) })).filter((x) => x.n.toLowerCase() !== x.c).sort((a, b) => a.n.localeCompare(b.n)),
    []
  );
  const save = async (c: string) => {
    setErr("");
    try {
      await api("/api/profile", { method: "PATCH", body: { country: c } });
      onSaved(c);
    } catch (e) {
      setErr((e as Error).message);
    }
  };
  return (
    <label className="mt-1.5 flex items-center gap-2 text-xs text-gray-400">
      <span>{value ? "Country:" : "Add your country:"}</span>
      <select
        value={value}
        onChange={(e) => save(e.target.value)}
        className="max-w-[170px] rounded-md border border-white/15 bg-black/30 px-2 py-1 text-xs text-ink outline-none focus:border-brand-500"
      >
        <option value="">Choose…</option>
        {list.map((x) => <option key={x.c} value={x.c}>{x.n}</option>)}
      </select>
      {err && <span className="text-red-400">{err}</span>}
    </label>
  );
}
