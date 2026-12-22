"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import AppShell from "@/components/AppShell";
import { useAuth } from "@/components/providers/AuthProvider";
import { api } from "@/lib/client";
import PayoutBadge from "@/components/PayoutBadge";

type Method = { id: number; name: string; description: string; field_label: string; min_points: number; logo: string; kind: "payout" | "credits"; points_per_credit: number };
type Wallet = {
  balance: number;
  earned: number;
  minCashout: number;
  pointsPerUsd: number;
  methods: Method[];
  withdrawals: { id: number; method_name: string; points: number; usd_cents: number; account: string; status: string; note: string | null; created_at: string; credits: number; code: string | null; code_used: boolean }[];
  history: { id: number; delta: number; reason: string; kind: string; created_at: string }[];
};

const usd = (c: number) => `$${(c / 100).toFixed(2)}`;
const pts = (n: number) => Math.floor(n).toLocaleString();
const card = "rounded-md border border-white/10 bg-surface p-5 shadow-sm";
const input = "w-full rounded-md border border-gray-300 bg-surface px-3 py-2.5 text-[15px] text-ink outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-100";

export default function WalletPage() {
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

  if (!w) return <AppShell title="Cash Out"><p className="text-sm text-gray-500">Loading…</p></AppShell>;

  const m = w.methods.find((x) => x.id === methodId) ?? null;
  const min = m?.min_points ?? w.minCashout;
  const can = w.balance >= w.minCashout;
  const pct = Math.min(100, (w.balance / w.minCashout) * 100);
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
    <AppShell title="Cash Out" subtitle={`1,000 points = $1.00 · Minimum to cash out: ${w.minCashout.toLocaleString()} points`}>
      <div className="mb-5 grid gap-4 sm:grid-cols-2">
        <div className="fd-score rounded-md border border-white/10 p-5 text-center">
          <p className="text-xs font-semibold uppercase tracking-wider text-gray-500">Your balance</p>
          <p className="mt-1 text-4xl font-bold text-brand-300">{pts(w.balance)} <span className="text-lg font-semibold text-gray-500">pts</span></p>
          <p className="text-sm text-gray-600">= {usd(Math.floor(w.balance) / 10)}</p>
        </div>
        <div className="rounded-md border border-white/10 bg-surface p-5">
          <div className="flex items-baseline justify-between text-sm">
            <span className="font-bold text-brand-300">Cash-out minimum</span>
            <span className="font-semibold">{pts(Math.min(w.balance, w.minCashout))} / {w.minCashout.toLocaleString()}</span>
          </div>
          <div className="mt-2 h-3 overflow-hidden rounded-full bg-white/10">
            <div className={`h-full rounded-full ${can ? "bg-emerald-500" : "bg-brand-500"}`} style={{ width: `${pct}%` }} />
          </div>
          <p className={`mt-2 text-sm ${can ? "font-semibold text-emerald-400" : "text-gray-600"}`}>
            {can ? "You can cash out!" : <>Earn <b>{Math.ceil(w.minCashout - w.balance).toLocaleString()}</b> more points to cash out. <Link href="/home" className="text-brand-400 hover:underline">Earn points →</Link></>}
          </p>
          <p className="mt-1 text-xs text-gray-500">Lifetime earned from offers and surveys: {pts(w.earned)} pts</p>
        </div>
      </div>

      {msg && (
        <p className={`mb-4 rounded-md border px-4 py-3 text-sm ${msg.ok ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-300" : "border-red-500/30 bg-red-500/10 text-red-400"}`}>{msg.text}</p>
      )}

      <section className={`${card} mb-5`}>
        <h2 className="text-lg font-bold text-ink">Request a cash out</h2>
        {banned ? (
          <p className="mt-2 text-sm text-red-400">Your account is banned, so cash outs are not available.</p>
        ) : w.methods.length === 0 ? (
          <p className="mt-2 text-sm text-gray-600">Cash-out options are coming soon. Keep earning — your points are safe.</p>
        ) : (
          <form onSubmit={submit} className="mt-4 space-y-4">
            <div className="flex flex-wrap gap-3">
              {w.methods.map((x) => (
                <button
                  type="button"
                  key={x.id}
                  onClick={() => setMethodId(x.id)}
                  className={`flex flex-col items-center gap-1.5 rounded-lg border p-2 transition ${x.id === methodId ? "border-brand-400 bg-brand-100 ring-2 ring-brand-400/60" : "border-gray-200 hover:border-brand-300"}`}
                >
                  <PayoutBadge name={x.name} logo={x.logo} />
                  <span className="text-xs text-gray-600">
                    {x.description || (x.kind === "credits" ? `1 credit = ${x.points_per_credit.toLocaleString()} pts` : `From ${x.min_points.toLocaleString()} pts`)}
                  </span>
                </button>
              ))}
            </div>
            {m && isCredits && (
              <div className="grid gap-4 sm:grid-cols-2">
                <label className="block text-sm font-medium text-gray-700">
                  How many FlyDollar Credits
                  <input className={`${input} mt-1`} inputMode="numeric" value={amount} onChange={(e) => setAmount(e.target.value.replace(/\D/g, "").slice(0, 4))} placeholder="1" />
                  <span className="mt-1 block text-xs text-gray-500">
                    {Number(amount) > 0 ? `Costs ${n.toLocaleString()} points` : `1 credit = ${m.points_per_credit.toLocaleString()} points`}
                    <button type="button" className="ml-2 text-brand-400 hover:underline" onClick={() => setAmount(String(Math.min(1000, Math.floor(w.balance / m.points_per_credit))))}>Max</button>
                  </span>
                </label>
                <div className="rounded-md border border-white/10 bg-black/20 p-3 text-xs text-gray-500">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src="/credits-logo.png" alt="FlyDollar Credits" className="mb-2 h-7 w-auto" />
                  Use credits to play the FlyDollar game. After the admin approves, a code appears in your requests below. Press <b className="text-ink">Redeem</b> to add the credits.
                </div>
              </div>
            )}
            {m && !isCredits && (
              <div className="grid gap-4 sm:grid-cols-2">
                <label className="block text-sm font-medium text-gray-700">
                  Points to cash out (min {min.toLocaleString()})
                  <input className={`${input} mt-1`} inputMode="numeric" value={amount} onChange={(e) => setAmount(e.target.value.replace(/\D/g, ""))} placeholder={String(min)} />
                  <span className="mt-1 block text-xs text-gray-500">
                    {n > 0 ? `= ${usd(Math.round(n / 10))}` : " "}
                    <button type="button" className="ml-2 text-brand-400 hover:underline" onClick={() => setAmount(String(Math.floor(w.balance)))}>Use all</button>
                  </span>
                </label>
                <label className="block text-sm font-medium text-gray-700">
                  {m.field_label}
                  <input className={`${input} mt-1`} value={account} onChange={(e) => setAccount(e.target.value)} maxLength={200} />
                </label>
              </div>
            )}
            <button disabled={busy || !can || !ready} className="fd-btn rounded-md px-6 py-2.5 font-bold disabled:opacity-50">
              {isCredits ? "Get FlyDollar Credits" : "Request cash out"}
            </button>
          </form>
        )}
      </section>

      {w.withdrawals.length > 0 && (
        <section className={`${card} mb-5`}>
          <h2 className="text-lg font-bold text-ink">Your cash-out requests</h2>
          <div className="mt-3 overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="text-left text-xs uppercase text-gray-500">
                <tr><th className="py-2 pr-3">#</th><th className="pr-3">Date</th><th className="pr-3">Option</th><th className="pr-3">Points</th><th className="pr-3">Amount</th><th>Status</th></tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {w.withdrawals.map((x) => (
                  <tr key={x.id}>
                    <td className="py-2 pr-3 text-gray-500">{x.id}</td>
                    <td className="pr-3">{new Date(x.created_at).toLocaleDateString()}</td>
                    <td className="pr-3">{x.method_name}</td>
                    <td className="pr-3">{x.points.toLocaleString()}</td>
                    <td className="pr-3">{x.credits > 0 ? `${x.credits.toLocaleString()} credit${x.credits === 1 ? "" : "s"}` : usd(x.usd_cents)}</td>
                    <td>
                      <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${x.status === "paid" ? "bg-emerald-500/10 text-emerald-400" : x.status === "rejected" ? "bg-red-500/10 text-red-400" : "bg-amber-500/10 text-amber-300"}`}>{x.status}</span>
                      {x.note && <span className="ml-2 text-xs text-gray-500">{x.note}</span>}
                      {x.code && (
                        <span className="mt-1.5 flex flex-wrap items-center gap-2">
                          <code className="rounded bg-black/30 px-2 py-0.5 font-mono text-xs font-bold tracking-wider text-amber-200">{x.code}</code>
                          {x.code_used ? (
                            <Link href="/game" className="text-xs font-bold text-emerald-400 hover:underline">Redeemed ✓ Play →</Link>
                          ) : (
                            <button type="button" disabled={busy} onClick={() => redeem(x.code!)} className="fd-btn rounded px-2.5 py-0.5 text-xs font-bold">
                              Redeem
                            </button>
                          )}
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      <section className={card}>
        <h2 className="text-lg font-bold text-ink">Points history</h2>
        {w.history.length === 0 ? (
          <p className="mt-2 text-sm text-gray-600">Nothing yet. <Link href="/home" className="text-brand-400 hover:underline">Start earning →</Link></p>
        ) : (
          <ul className="mt-3 divide-y divide-gray-100 text-sm">
            {w.history.map((h) => (
              <li key={h.id} className="flex items-center justify-between gap-3 py-2">
                <span className="min-w-0">
                  <span className="block truncate text-ink">{h.reason}</span>
                  <span className="text-xs text-gray-500">{new Date(h.created_at).toLocaleString()}</span>
                </span>
                <span className={`shrink-0 font-semibold ${h.delta >= 0 ? "text-emerald-400" : "text-red-400"}`}>
                  {h.delta >= 0 ? "+" : ""}{h.delta.toLocaleString()}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </AppShell>
  );
}
