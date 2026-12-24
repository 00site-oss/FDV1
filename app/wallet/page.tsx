"use client";

import React, { Suspense, useCallback, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import AppShell from "@/components/AppShell";
import { useAuth } from "@/components/providers/AuthProvider";
import { api } from "@/lib/client";
import PayoutBadge from "@/components/PayoutBadge";
import CashoutSteps from "@/components/CashoutSteps";
import EarningsProgress from "@/components/EarningsProgress";

type Method = { id: number; name: string; description: string; field_label: string; min_points: number; logo: string; kind: "payout" | "credits"; points_per_credit: number };
type Wallet = {
  balance: number;
  earned: number;
  minCashout: number;
  pointsPerUsd: number;
  methods: Method[];
  withdrawals: { id: number; method_name: string; points: number; usd_cents: number; account: string; status: string; note: string | null; created_at: string; handled_at: string | null; credits: number; code: string | null; code_used: boolean }[];
  history: { id: number; delta: number; reason: string; kind: string; created_at: string }[];
};

const usd = (c: number) => `$${(c / 100).toFixed(2)}`;
const pts = (n: number) => Math.floor(n).toLocaleString();
const card = "rounded-[8px] border border-line bg-panel-dark p-4";
const input = "w-full border border-field bg-deep px-3 py-2 text-[16px] md:text-[14px] text-ink outline-none focus:border-mint";

export default function WalletPage() {
  return <Suspense><CashOut /></Suspense>; // useSearchParams needs it
}

function CashOut() {
  const picked = Number(useSearchParams().get("option")) || null; // from the cash-out row
  const { refresh, banned } = useAuth();
  const [w, setW] = useState<Wallet | null>(null);
  const [methodId, setMethodId] = useState<number | null>(null);
  const [amount, setAmount] = useState("");
  const [account, setAccount] = useState("");
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    const d = await api<Wallet>("/api/wallet");
    setW(d);
    setMethodId((m) => m ?? d.methods[0]?.id ?? null);
  }, []);
  useEffect(() => { load().catch(() => {}); }, [load]);
  useEffect(() => { if (picked) { setMethodId(picked); setAmount(""); setAccount(""); } }, [picked]);

  if (!w) return <AppShell title="Cash out"><p className="text-[14px] text-gray-500">Loading…</p></AppShell>;

  const m = w.methods.find((x) => x.id === methodId) ?? null;
  const min = m?.min_points ?? w.minCashout;
  const can = w.balance >= w.minCashout;
  const isCredits = m?.kind === "credits";
  // for credits the box holds a number of credits; everything else is points
  const n = isCredits ? Number(amount) * (m?.points_per_credit ?? 0) : Number(amount);
  const ready = !!m && n >= min && n <= w.balance && (isCredits ? Number(amount) >= 1 : !!account.trim());

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!m) return;
    const ask = isCredits
      ? `Swap ${n.toLocaleString()} points for ${Number(amount).toLocaleString()} FlyDollar Credit${Number(amount) === 1 ? "" : "s"}?`
      : `Cash out ${n.toLocaleString()} points (${usd(Math.round(n / 10))}) via ${m.name} to ${account}?`;
    if (!confirm(ask)) return;
    setBusy(true);
    setMsg(null);
    try {
      const r = await api<{ id: number }>("/api/wallet/withdraw", { body: { methodId: m.id, points: n, account } });
      setMsg({
        ok: true,
        text: isCredits
          ? `Request #${r.id} sent. Once the admin approves it, your FlyDollar Credits code shows below. Press Redeem to add the credits.`
          : `Request #${r.id} sent. The admin will process it and you'll see the status below.`,
      });
      setAmount("");
      await Promise.all([load(), refresh()]);
    } catch (e2) {
      setMsg({ ok: false, text: (e2 as Error).message });
    } finally {
      setBusy(false);
    }
  };

  const redeem = async (code: string) => {
    setBusy(true);
    setMsg(null);
    try {
      const r = await api<{ credits: number }>("/api/bonus", { body: { code } });
      setMsg({ ok: true, text: `+${r.credits.toLocaleString()} FlyDollar Credits added. The game is ready.` });
      await Promise.all([load(), refresh()]);
    } catch (e) {
      setMsg({ ok: false, text: (e as Error).message });
    } finally {
      setBusy(false);
    }
  };

  return (
    <AppShell title="Cash out" subtitle={`1,000 points is $1. You can cash out from ${w.minCashout.toLocaleString()} points.`}>
      <EarningsProgress refreshKey={w} />

      {msg && (
        <p className={`mb-3 px-4 py-3 text-[14px] ${msg.ok ? "bg-pine text-mint" : "bg-red-500/15 text-red-300"}`}>{msg.text}</p>
      )}

      <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-2.5 xl:grid-cols-[minmax(0,1fr)_340px]">
      <div className="min-w-0 space-y-2.5">
      <section id="request" className={`scroll-mt-[65px] ${card}`}>
        <h2 className="text-[17px] leading-tight">Request a cash out</h2>
        {banned ? (
          <p className="mt-2 text-[14px] text-red-400">Not available while your account is suspended.</p>
        ) : w.methods.length === 0 ? (
          <p className="mt-2 text-[14px] text-gray-600">Cash-out options are coming soon. Keep earning — your points are safe.</p>
        ) : (
          <form onSubmit={submit} className="mt-3 space-y-4">
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              {w.methods.map((x) => {
                const on = x.id === methodId;
                return (
                  <button
                    type="button"
                    aria-pressed={on}
                    aria-label={x.name}
                    key={x.id}
                    onClick={() => { setMethodId(x.id); setAmount(""); setAccount(""); }}
                    className={`relative flex min-h-[78px] flex-col items-center justify-center gap-0.5 rounded-[8px] border-2 px-2 py-2 transition-colors ${on ? "border-mint-note bg-pine" : "border-line bg-deep hover:border-field"}`}
                  >
                    {on && <svg viewBox="0 0 24 24" aria-hidden className="absolute right-1.5 top-1.5 h-4 w-4 rounded-full bg-mint-note p-0.5 text-mint-ink" fill="none" stroke="currentColor" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>}
                    <PayoutBadge name={x.name} logo={x.logo} className="!h-[38px] !w-auto max-w-full !border-0 !bg-transparent !px-0" />
                    <span className="text-[13px] text-gray-700">From {(x.kind === "credits" ? Math.max(x.min_points, x.points_per_credit) : x.min_points).toLocaleString()} points</span>
                  </button>
                );
              })}
            </div>
            {m?.description && <p className="text-gray-700">{m.description}</p>}
            {m && isCredits && (
              <div className="grid gap-4 sm:grid-cols-2">
                <label className="block text-[14px] font-medium">
                  How many FlyDollar Credits
                  <input className={`${input} mt-1`} inputMode="numeric" value={amount} onChange={(e) => setAmount(e.target.value.replace(/\D/g, "").slice(0, 4))} placeholder="1" />
                  <span className="mt-1 block text-[14px] text-gray-500">
                    {Number(amount) > 0 ? `Costs ${n.toLocaleString()} points` : `1 credit = ${m.points_per_credit.toLocaleString()} points`}
                    <button type="button" className="ml-2 text-brand-400 hover:underline" onClick={() => setAmount(String(Math.min(1000, Math.floor(w.balance / m.points_per_credit))))}>Max</button>
                  </span>
                </label>
                <div className="bg-deep p-3 text-[14px] text-gray-500">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src="/credits-logo.png" alt="FlyDollar Credits" className="mb-2 h-7 w-auto" />
                  Use credits to play the FlyDollar game. After the admin approves, a code appears in your requests below. Press <b className="text-ink">Redeem</b> to add the credits.
                </div>
              </div>
            )}
            {m && !isCredits && (
              <div className="grid gap-4 sm:grid-cols-2">
                <label className="block text-[14px] font-medium">
                  Points to cash out (min {min.toLocaleString()})
                  <input className={`${input} mt-1`} inputMode="numeric" value={amount} onChange={(e) => setAmount(e.target.value.replace(/\D/g, ""))} placeholder={String(min)} />
                  <span className="mt-1 block text-[14px] text-gray-500">
                    {n > 0 ? `= ${usd(Math.round(n / 10))}` : " "}
                    <button type="button" className="ml-2 text-brand-400 hover:underline" onClick={() => setAmount(String(Math.floor(w.balance)))}>Use all</button>
                  </span>
                </label>
                <label className="block text-[14px] font-medium">
                  {m.field_label}
                  <input className={`${input} mt-1`} value={account} onChange={(e) => setAccount(e.target.value)} maxLength={200} />
                </label>
              </div>
            )}
            <button disabled={busy || !can || !ready} className="fd-btn px-5 py-2.5 text-[15px] disabled:opacity-50">
              {isCredits ? "Get FlyDollar Credits" : "Request cash out"}
            </button>
          </form>
        )}
      </section>

      {w.withdrawals.length > 0 && (
        <section className={card}>
          <h2 className="text-[17px] leading-tight">Your cash-out requests</h2>
          <ul className="mt-2 divide-y divide-line">
            {w.withdrawals.map((x) => (
              <li key={x.id} className="grid items-center gap-x-6 gap-y-3 py-3 last:pb-0 sm:grid-cols-[minmax(0,1fr)_minmax(0,300px)]">
                <div className="min-w-0">
                  <p><b className="text-[15px]">{x.credits > 0 ? `${x.credits.toLocaleString()} credit${x.credits === 1 ? "" : "s"}` : usd(x.usd_cents)}</b> <span className="text-gray-700">{x.method_name}</span></p>
                  <p className="text-[13px] text-gray-500">{x.points.toLocaleString()} points, request #{x.id}</p>
                  {x.note && <p className="mt-1 text-[13px] text-gray-700">{x.note}</p>}
                  {x.code && (
                    <p className="mt-1.5 flex flex-wrap items-center gap-2">
                      <code className="rounded bg-deep px-2 py-0.5 font-mono font-bold tracking-wider text-amber-200">{x.code}</code>
                      {x.code_used ? <Link href="/game" className="font-bold text-emerald-400 hover:underline">Redeemed. Play</Link>
                        : <button type="button" disabled={busy} onClick={() => redeem(x.code!)} className="fd-btn px-4 py-1 text-[13px]">Redeem</button>}
                    </p>
                  )}
                </div>
                <CashoutSteps status={x.status} created={x.created_at} handled={x.handled_at} />
              </li>
            ))}
          </ul>
        </section>
      )}

      </div>
      <section className={card}>
        <h2 className="text-[17px] leading-tight">Points history</h2>
        {w.history.length === 0 ? (
          <p className="mt-2 text-[14px] text-gray-600">Nothing yet. <Link href="/home" className="text-brand-400 hover:underline">Start earning</Link></p>
        ) : (
          <ul className="fd-scroll mt-3 divide-y divide-line text-[14px] xl:max-h-[560px] xl:overflow-y-auto xl:pr-2">
            {w.history.map((h) => (
              <li key={h.id} className="flex items-center justify-between gap-3 py-2">
                <span className="min-w-0">
                  <span className="block truncate text-ink">{h.reason}</span>
                  <span className="text-[14px] text-gray-500">{new Date(h.created_at).toLocaleString()}</span>
                </span>
                <span className={`shrink-0 font-semibold ${h.delta >= 0 ? "text-emerald-400" : "text-red-400"}`}>
                  {h.delta >= 0 ? "+" : ""}{h.delta.toLocaleString()}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>
      </div>
    </AppShell>
  );
}
