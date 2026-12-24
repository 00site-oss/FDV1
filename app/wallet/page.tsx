"use client";

import React, { Suspense, useCallback, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import AppShell from "@/components/AppShell";
import { useAuth } from "@/components/providers/AuthProvider";
import { api } from "@/lib/client";
import PayoutBadge from "@/components/PayoutBadge";
import Goal from "@/components/Goal";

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
const card = "bg-panel-dark p-4";
const input = "w-full border border-field bg-deep px-3 py-2 text-[16px] md:text-[14px] text-ink outline-none focus:border-mint";

export default function WalletPage() {
  return <Suspense><CashOut /></Suspense>; // useSearchParams needs it
}

function CashOut() {
  const router = useRouter();
  const picked = Number(useSearchParams().get("option")) || null; // from the cash-out row
  const { refresh, banned } = useAuth();
  const [w, setW] = useState<Wallet | null>(null);
  const [methodId, setMethodId] = useState<number | null>(null); // the form shows once an option is picked
  const [amount, setAmount] = useState("");
  const [account, setAccount] = useState("");
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    const d = await api<Wallet>("/api/wallet");
    setW(d);
  }, []);
  useEffect(() => { load().catch(() => {}); }, [load]);
  useEffect(() => { if (picked) { setMethodId(picked); setAmount(""); setAccount(""); } }, [picked]);

  /** Open the form for an option, or close it. */
  const choose = (id: number | null) => {
    setMethodId(id);
    setAmount("");
    setAccount("");
    if (picked) router.replace("/wallet", { scroll: false }); // so the same option in the cash-out row works again
  };

  if (!w) return <AppShell title="Cash out"><p className="text-[14px] text-gray-500">Loading…</p></AppShell>;

  // shown on the closed drop-down, so a code or an open request isn't overlooked
  const codes = w.withdrawals.filter((x) => x.code && !x.code_used).length;
  const waiting = w.withdrawals.filter((x) => x.status === "pending").length;
  const requestHint = codes ? `${codes} code${codes === 1 ? "" : "s"} to redeem` : waiting ? `${waiting} pending` : undefined;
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
          ? `Request #${r.id} sent. Once the admin approves it, your code shows under "Your cash-out requests". Press Redeem to add the credits.`
          : `Request #${r.id} sent. You can follow it under "Your cash-out requests".`,
      });
      choose(null);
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
      <div className="mb-3 grid gap-2.5 sm:grid-cols-2">
        <Goal label={usd(Math.floor(w.balance / 10))} have={w.balance} need={min} done="You can cash out!" todo={(x) => `Earn ${x} more points${m ? ` for ${m.name}` : ""}`} href={w.balance >= min ? "#request" : "/home"} />
        <div className="bg-panel-dark px-4 py-3">
          <p className="font-head text-[15px] font-bold">Lifetime earned</p>
          <p className="mt-1.5 text-gray-700">{pts(w.earned)} points from offers and surveys</p>
        </div>
      </div>

      {msg && (
        <p className={`mb-3 px-4 py-3 text-[14px] ${msg.ok ? "bg-pine text-mint" : "bg-red-500/15 text-red-300"}`}>{msg.text}</p>
      )}

      <section id="request" className={`scroll-mt-[65px] ${card} mb-3`}>
        <h2 className="text-[17px] leading-tight">Request a cash out</h2>
        {!m && !banned && w.methods.length > 0 && <p className="mt-1 text-gray-600">Pick an option to start.</p>}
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
                    aria-expanded={on}
                    aria-label={x.name}
                    key={x.id}
                    onClick={() => { setMsg(null); choose(on ? null : x.id); }}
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
                  Use credits to play the FlyDollar game. After the admin approves, a code appears under "Your cash-out requests". Press <b className="text-ink">Redeem</b> to add the credits.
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
            {m && (
              <button disabled={busy || !can || !ready} className="fd-btn px-5 py-2.5 text-[15px] disabled:opacity-50">
                {isCredits ? "Get FlyDollar Credits" : "Request cash out"}
              </button>
            )}
          </form>
        )}
      </section>

      {w.withdrawals.length > 0 && (
        <Drop title="Your cash-out requests" hint={requestHint}>
          <div className="overflow-x-auto">
            <table className="w-full text-[14px]">
              <thead className="text-left text-[14px] text-gray-500">
                <tr><th className="py-2 pr-3 font-medium">#</th><th className="pr-3 font-medium">Date</th><th className="pr-3 font-medium">Option</th><th className="pr-3 font-medium">Points</th><th className="pr-3 font-medium">Amount</th><th className="font-medium">Status</th></tr>
              </thead>
              <tbody className="divide-y divide-line">
                {w.withdrawals.map((x) => (
                  <tr key={x.id}>
                    <td className="whitespace-nowrap py-2 pr-5 text-gray-500">{x.id}</td>
                    <td className="whitespace-nowrap pr-5">{new Date(x.created_at).toLocaleDateString()}</td>
                    <td className="whitespace-nowrap pr-5">{x.method_name}</td>
                    <td className="whitespace-nowrap pr-5">{x.points.toLocaleString()}</td>
                    <td className="whitespace-nowrap pr-5">{x.credits > 0 ? `${x.credits.toLocaleString()} credit${x.credits === 1 ? "" : "s"}` : usd(x.usd_cents)}</td>
                    <td>
                      <span className={`rounded-full px-2 py-0.5 text-[14px] font-semibold ${x.status === "paid" ? "bg-emerald-500/10 text-emerald-400" : x.status === "rejected" ? "bg-red-500/10 text-red-400" : "bg-amber-500/10 text-amber-300"}`}>{x.status}</span>
                      {x.note && <span className="ml-2 text-[14px] text-gray-500">{x.note}</span>}
                      {x.code && (
                        <span className="mt-1.5 flex flex-wrap items-center gap-2">
                          <code className="rounded bg-black/30 px-2 py-0.5 font-mono text-[14px] font-bold tracking-wider text-amber-200">{x.code}</code>
                          {x.code_used ? (
                            <Link href="/game" className="text-[14px] font-bold text-emerald-400 hover:underline">Redeemed. Play</Link>
                          ) : (
                            <button type="button" disabled={busy} onClick={() => redeem(x.code!)} className="fd-btn px-4 py-1 text-[13px]">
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
        </Drop>
      )}

      <Drop title="Points history">
        {w.history.length === 0 ? (
          <p className="text-[14px] text-gray-600">Nothing yet. <Link href="/home" className="text-brand-400 hover:underline">Start earning</Link></p>
        ) : (
          <ul className="divide-y divide-line text-[14px]">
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
      </Drop>
    </AppShell>
  );
}

/** A section that stays closed until it's opened. The hint shows what's waiting inside. */
function Drop({ title, hint, children }: { title: string; hint?: string; children: React.ReactNode }) {
  return (
    <details className="group mb-3 bg-panel-dark last:mb-0">
      <summary className="flex cursor-pointer list-none items-center gap-3 p-4 transition-colors hover:text-mint [&::-webkit-details-marker]:hidden">
        <h2 className="min-w-0 flex-1 text-[17px] leading-tight">{title}</h2>
        {hint && <span className="text-[13px] font-semibold text-amber-300">{hint}</span>}
        <svg viewBox="0 0 24 24" aria-hidden className="h-5 w-5 shrink-0 text-gray-500 transition-transform group-open:rotate-180" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M6 9l6 6 6-6" /></svg>
      </summary>
      <div className="px-4 pb-4">{children}</div>
    </details>
  );
}
