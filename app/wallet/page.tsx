"use client";

import React, { Suspense, useCallback, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import AppShell from "@/components/AppShell";
import { useAuth } from "@/components/providers/AuthProvider";
import { api } from "@/lib/client";
import Checkout, { type Order } from "@/components/Checkout";
import GameCard from "@/components/GameCard";
import Flag, { Flags, countryName } from "@/components/Flag";
import { money as face } from "@/lib/money";
import PayoutBadge from "@/components/PayoutBadge";

type Method = { id: number; name: string; description: string; field_label: string; min_points: number; logo: string; kind: "payout" | "credits" | "giftcard"; points_per_credit: number; currency: string; countries: string[]; amounts: { cents: number; points: number }[] };
type Wallet = {
  balance: number;
  minCashout: number;
  methods: Method[];
};

const usd = (c: number) => `$${(c / 100).toFixed(2)}`;
const input = "w-full px-3 py-2 text-[16px] text-ink outline-none fd-field md:text-[14px]";

export default function WalletPage() {
  return <Suspense><CashOut /></Suspense>; // useSearchParams needs it
}

function CashOut() {
  const router = useRouter();
  const picked = Number(useSearchParams().get("option")) || null; // from the cash-out row
  const { refresh, banned, card: vgc, money, currency } = useAuth();
  const [w, setW] = useState<Wallet | null>(null);
  const [methodId, setMethodId] = useState<number | null>(null); // the form shows once an option is picked
  const [amount, setAmount] = useState("");
  const [account, setAccount] = useState("");
  const [cents, setCents] = useState<number | null>(null); // gift card: the chosen amount
  const [order, setOrder] = useState<Order | null>(null); // being paid for

  const load = useCallback(async () => {
    const d = await api<Wallet>("/api/wallet");
    setW(d);
  }, []);
  useEffect(() => { load().catch(() => {}); }, [load]);
  useEffect(() => { if (picked) { setMethodId(picked); setAmount(""); setAccount(""); setCents(null); } }, [picked]);

  /** Open the form for an option, or close it. */
  const choose = (id: number | null) => {
    setMethodId(id);
    setAmount("");
    setAccount("");
    setCents(null);
    if (picked) router.replace("/wallet.cgi", { scroll: false }); // so the same option in the cash-out row works again
  };

  if (!w) return <AppShell title="Cash out"><p className="text-[14px] text-gray-500">Loading…</p></AppShell>;

  const m = w.methods.find((x) => x.id === methodId) ?? null;
  const min = m?.min_points ?? w.minCashout;
  const can = w.balance >= w.minCashout;
  const isGift = m?.kind === "giftcard";
  const card = isGift ? m!.amounts.find((x) => x.cents === cents) ?? null : null;
  const isCredits = m?.kind === "credits";
  // for credits the box holds a number of credits; everything else is points
  const n = isCredits ? Number(amount) * (m?.points_per_credit ?? 0) : Number(amount);
  const ready = !!m && n >= min && n <= w.balance && (isCredits ? Number(amount) >= 1 : !!account.trim());

  const usable = !vgc || vgc.state === "active";

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!m || !usable) return;
    const base = { name: m.name, logo: m.logo };
    if (isGift) {
      if (card) setOrder({ ...base, points: card.points, gets: `${face(card.cents, m.currency)} ${m.name} gift card`, body: { methodId: m.id, amount: card.cents, points: card.points } });
    } else if (isCredits) setOrder({ ...base, points: n, credits: true, gets: `${Number(amount).toLocaleString()} FlyDollar Credit${Number(amount) === 1 ? "" : "s"}`, body: { methodId: m.id, points: n } });
    else setOrder({ ...base, points: n, gets: `${usd(Math.round(n / 10))} by ${m.name}`, to: account.trim(), body: { methodId: m.id, points: n, account } });
  };

  return (
    <AppShell title="Cash out">
      <GameCard />

      <section id="request" className="scroll-mt-[72px] p-4 fd-glass fd-violet md:p-5">
        <h2 className="text-[17px] leading-tight">Request a cash out</h2>
        {!m && !banned && w.methods.length > 0 && <p className="mt-1 text-gray-600">1,000 points is $1{currency !== "USD" && ` (about ${money(1000, true)})`}. You can cash out from {w.minCashout.toLocaleString()} points. Pick an option to start.</p>}
        {banned ? (
          <p className="mt-2 text-[14px] text-[#FF9AA5]">Not available while your account is suspended.</p>
        ) : w.methods.length === 0 ? (
          <p className="mt-2 text-[14px] text-gray-600">There are no cash-out options for your country right now. Keep earning, your points are safe.</p>
        ) : (
          <form onSubmit={submit} className="mt-3 space-y-4">
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              {w.methods.map((x) => {
                const on = x.id === methodId;
                const out = x.kind === "giftcard" && !x.amounts.length;
                const from = x.kind === "giftcard" ? Math.min(...x.amounts.map((a) => a.points)) : x.kind === "credits" ? Math.max(x.min_points, x.points_per_credit) : x.min_points;
                return (
                  <button
                    type="button"
                    aria-expanded={on}
                    aria-label={x.name}
                    key={x.id}
                    disabled={out}
                    onClick={() => choose(on ? null : x.id)}
                    className={`relative flex min-h-[78px] flex-col items-center justify-center gap-0.5 px-2 py-2 fd-glass fd-press disabled:opacity-60 ${on ? "fd-on" : ""}`}
                  >
                    {on && <svg viewBox="0 0 24 24" aria-hidden className="absolute -right-1.5 -top-1.5 h-[18px] w-[18px] rounded-full bg-gold-note p-0.5 text-bg" fill="none" stroke="currentColor" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>}
                    <PayoutBadge name={x.name} logo={x.logo} className="!h-[38px] !w-auto max-w-full !border-0 !bg-transparent !px-0" />
                    <span className="text-[13px] text-gray-700">{out ? "Out of stock" : `From ${from.toLocaleString()} points`}</span>
                    {!out && x.kind !== "credits" && <span className="text-[12px] text-gray-600">{money(from, true)}</span>}
                    {(x.countries.length > 0 || x.kind === "giftcard") && (
                      <span className="mt-0.5 flex items-center gap-2 text-[12px] font-semibold text-gold">{x.kind === "giftcard" && "Instant"}<Flags codes={x.countries} /></span>
                    )}
                  </button>
                );
              })}
            </div>
            {m?.description && <p className="text-gray-700">{m.description}</p>}
            {m && m.countries.length > 0 && (
              <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-gray-700">
                Works in
                {m.countries.map((c) => <span key={c} className="inline-flex items-center gap-1.5"><Flag code={c} />{countryName(c)}</span>)}
              </p>
            )}
            {m && isGift && (
              <div role="radiogroup" aria-label="Amount" className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                {m.amounts.map((x) => (
                  <button key={x.cents} type="button" role="radio" aria-checked={x.cents === cents} onClick={() => setCents(x.cents)}
                    className={`px-3 py-2.5 text-left fd-glass fd-press ${x.cents === cents ? "fd-on" : ""}`}>
                    <span className="block text-[17px] font-bold">{face(x.cents, m.currency)}</span>
                    <span className="block text-[13px] text-gray-600">{x.points.toLocaleString()} points</span>
                  </button>
                ))}
              </div>
            )}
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
                <div className="rounded-[8px] bg-deep p-3 text-[14px] text-gray-500">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src="/credits-logo.png" alt="FlyDollar Credits" className="mb-2 h-7 w-auto" />
                  Use credits to play the FlyDollar game. After the admin approves, a code appears in your Profile. Press <b className="text-ink">Redeem</b> there to add the credits.
                </div>
              </div>
            )}
            {m && !isCredits && !isGift && (
              <div className="grid gap-4 sm:grid-cols-2">
                <label className="block text-[14px] font-medium">
                  Points to cash out (min {min.toLocaleString()})
                  <input className={`${input} mt-1`} inputMode="numeric" value={amount} onChange={(e) => setAmount(e.target.value.replace(/\D/g, ""))} placeholder={String(min)} />
                  <span className="mt-1 block text-[14px] text-gray-500">
                    {n > 0 ? `= ${usd(Math.round(n / 10))}${currency !== "USD" ? ` (about ${money(n, true)})` : ""}` : " "}
                    <button type="button" className="ml-2 text-brand-400 hover:underline" onClick={() => setAmount(String(Math.floor(w.balance)))}>Use all</button>
                  </span>
                </label>
                <label className="block text-[14px] font-medium">
                  {m.field_label}
                  <input className={`${input} mt-1`} value={account} onChange={(e) => setAccount(e.target.value)} maxLength={200} />
                </label>
              </div>
            )}
            {m && !isGift && w.balance < min && <p className="text-[13px] text-gold">You need {Math.ceil(min - w.balance).toLocaleString()} more points for {m.name}.</p>}
            {m && !usable && <p className="text-[13px] text-gold">{vgc!.state === "inactive" ? "Activate your game card first, at the top of this page." : "Your game card can't be used right now, see the top of this page."}</p>}
            {isGift && (
              <button disabled={!usable || !card} className="fd-btn px-5 py-2.5 text-[15px] disabled:opacity-50">
                {card ? `Redeem for ${card.points.toLocaleString()} points` : "Choose an amount"}
              </button>
            )}
            {m && !isGift && (
              <button disabled={!usable || !can || !ready} className="fd-btn px-5 py-2.5 text-[15px] disabled:opacity-50">
                {isCredits ? "Get FlyDollar Credits" : "Request cash out"}
              </button>
            )}
          </form>
        )}
      </section>
      {currency !== "USD" && <p className="mt-3 text-[12px] text-gray-500">Amounts in {currency} are for information and follow the daily rate. Cash-outs are worked out in US dollars. <a href="https://www.exchangerate-api.com" target="_blank" rel="noopener noreferrer" className="hover:underline">Rates By Exchange Rate API</a></p>}
      {order && <Checkout order={order} onClose={() => setOrder(null)} onDone={async () => { await Promise.all([load(), refresh()]); }} />}
    </AppShell>
  );
}
