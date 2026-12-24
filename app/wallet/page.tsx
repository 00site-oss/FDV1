"use client";

import React, { Suspense, useCallback, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import AppShell from "@/components/AppShell";
import { useAuth } from "@/components/providers/AuthProvider";
import { api } from "@/lib/client";
import PayoutBadge from "@/components/PayoutBadge";

type Method = { id: number; name: string; description: string; field_label: string; min_points: number; logo: string; kind: "payout" | "credits"; points_per_credit: number };
type Wallet = {
  balance: number;
  minCashout: number;
  methods: Method[];
};

const usd = (c: number) => `$${(c / 100).toFixed(2)}`;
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
          ? `Request #${r.id} sent. Once the admin approves it, your code shows in your Profile. Press Redeem there to add the credits.`
          : `Request #${r.id} sent. You can follow it in your Profile.`,
      });
      choose(null);
      await Promise.all([load(), refresh()]);
    } catch (e2) {
      setMsg({ ok: false, text: (e2 as Error).message });
    } finally {
      setBusy(false);
    }
  };

  return (
    <AppShell title="Cash out" subtitle={`1,000 points is $1. You can cash out from ${w.minCashout.toLocaleString()} points.`}>
      {msg && (
        <p className={`mb-3 px-4 py-3 text-[14px] ${msg.ok ? "bg-pine text-mint" : "bg-red-500/15 text-red-300"}`}>{msg.text} {msg.ok && <Link href="/profile" className="font-semibold underline">Open Profile</Link>}</p>
      )}

      <section id="request" className="scroll-mt-[65px] bg-panel-dark p-4">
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
                  Use credits to play the FlyDollar game. After the admin approves, a code appears in your Profile. Press <b className="text-ink">Redeem</b> there to add the credits.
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
            {m && w.balance < min && <p className="text-[13px] text-amber-300">You need {Math.ceil(min - w.balance).toLocaleString()} more points for {m.name}.</p>}
            {m && (
              <button disabled={busy || !can || !ready} className="fd-btn px-5 py-2.5 text-[15px] disabled:opacity-50">
                {isCredits ? "Get FlyDollar Credits" : "Request cash out"}
              </button>
            )}
          </form>
        )}
      </section>
    </AppShell>
  );
}
