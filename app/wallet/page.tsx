"use client";

import React, { Suspense, useCallback, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import AppShell from "@/components/AppShell";
import { useAuth } from "@/components/providers/AuthProvider";
import { api } from "@/lib/client";
import Dialog from "@/components/Dialog";
import CopyCode from "@/components/CopyCode";
import Flag, { Flags, countryName } from "@/components/Flag";
import { money } from "@/lib/money";
import PayoutBadge from "@/components/PayoutBadge";

type Method = { id: number; name: string; description: string; field_label: string; min_points: number; logo: string; kind: "payout" | "credits" | "giftcard"; points_per_credit: number; currency: string; countries: string[]; amounts: { cents: number; points: number }[] };
type Gift = { id: number; code: string; face: string; declined?: undefined } | { declined: string; short?: boolean };
type Wallet = {
  balance: number;
  minCashout: number;
  methods: Method[];
};

const usd = (c: number) => `$${(c / 100).toFixed(2)}`;
const input = "w-full rounded-[3px] border border-field bg-deep px-3 py-2 text-[16px] md:text-[14px] text-ink outline-none focus:border-gold";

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
  const [cents, setCents] = useState<number | null>(null); // gift card: the chosen amount
  const [gift, setGift] = useState<{ m: Method; r: Gift } | null>(null); // gift card: the code, or why it was declined
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [busy, setBusy] = useState(false);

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
    if (picked) router.replace("/wallet", { scroll: false }); // so the same option in the cash-out row works again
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

  const redeem = async () => {
    if (!m || !card) return;
    setBusy(true);
    setMsg(null);
    try {
      const r = await api<Gift>("/api/wallet/withdraw", { body: { methodId: m.id, amount: card.cents, points: card.points } });
      setGift({ m, r });
      if (!r.declined) choose(null);
      await Promise.all([load(), refresh()]).catch(() => {});
    } catch (e) {
      setMsg({ ok: false, text: `${(e as Error).message} Check your Profile before you try again.` });
    } finally {
      setBusy(false);
    }
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isGift) return redeem();
    if (!m) return;
    const ask = isCredits
      ? `Swap ${n.toLocaleString()} points for ${Number(amount).toLocaleString()} FlyDollar Credit${Number(amount) === 1 ? "" : "s"}?`
      : `Cash out ${n.toLocaleString()} points (${usd(Math.round(n / 10))}) via ${m.name} to ${account}?`;
    if (!confirm(ask)) return;
    setBusy(true);
    setMsg(null);
    try {
      const r = await api<{ id: number; sent?: { ltc: string } }>("/api/wallet/withdraw", { body: { methodId: m.id, points: n, account } });
      setMsg({
        ok: true,
        text: isCredits
          ? `Request #${r.id} sent. Once the admin approves it, your code shows in your Profile. Press Redeem there to add the credits.`
          : r.sent ? `${r.sent.ltc} LTC is on its way to your wallet. It can take a few minutes to arrive.`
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
    <AppShell title="Cash out">
      {msg && (
        <p className={`mb-3 rounded-[4px] px-4 py-3 text-[14px] ${msg.ok ? "bg-pine text-gold" : "bg-[#7A1526]/70 text-[#FFD5DA]"}`}>{msg.text} {msg.ok && <Link href="/profile" className="font-semibold underline">Open Profile</Link>}</p>
      )}

      <section id="request" className="scroll-mt-[48px] md:scroll-mt-[58px]">
        <h2 className="text-[17px] leading-tight">Request a cash out</h2>
        {!m && !banned && w.methods.length > 0 && <p className="mt-1 text-gray-600">1,000 points is $1. You can cash out from {w.minCashout.toLocaleString()} points. Pick an option to start.</p>}
        {banned ? (
          <p className="mt-2 text-[14px] text-[#FFB3BA]">Not available while your account is suspended.</p>
        ) : w.methods.length === 0 ? (
          <p className="mt-2 text-[14px] text-gray-600">There are no cash-out options for your country right now. Keep earning, your points are safe.</p>
        ) : (
          <form onSubmit={submit} className="mt-3 space-y-3">
            <div className="gl-join -mx-3 grid-cols-2 border-y border-[#A5C2DF] sm:grid-cols-3 md:-mx-4 md:grid-cols-[repeat(auto-fit,minmax(200px,1fr))]">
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
                    onClick={() => { setMsg(null); choose(on ? null : x.id); }}
                    className={`relative flex min-h-[70px] flex-col items-center justify-center gap-0.5 rounded-[4px] gl-glass px-2 py-2 disabled:opacity-60 ${on ? "outline outline-[3px] -outline-offset-[3px] outline-gold-note" : ""}`}
                  >
                    {on && <svg viewBox="0 0 24 24" aria-hidden className="absolute right-1.5 top-1.5 h-4 w-4 rounded-full bg-gold-note p-0.5 text-gold-ink" fill="none" stroke="currentColor" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>}
                    <PayoutBadge name={x.name} logo={x.logo} className="!h-[38px] !w-auto max-w-full !border-0 !bg-transparent !px-0" />
                    <span className="text-[13px] text-gray-700">{out ? "Out of stock" : `From ${from.toLocaleString()} points`}</span>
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
              <div role="radiogroup" aria-label="Amount" className="grid max-w-[880px] grid-cols-2 gap-2 sm:grid-cols-4">
                {m.amounts.map((x) => (
                  <button key={x.cents} type="button" role="radio" aria-checked={x.cents === cents} onClick={() => setCents(x.cents)}
                    className={`rounded-[3px] border px-3 py-2.5 text-left transition-colors ${x.cents === cents ? "border-gold bg-panel-on" : "border-line bg-deep hover:border-field"}`}>
                    <span className="block text-[17px] font-bold">{money(x.cents, m.currency)}</span>
                    <span className="block text-[13px] text-gray-600">{x.points.toLocaleString()} points</span>
                  </button>
                ))}
              </div>
            )}
            {m && isCredits && (
              <div className="grid max-w-[880px] gap-4 sm:grid-cols-2">
                <label className="block text-[14px] font-medium">
                  How many FlyDollar Credits
                  <input className={`${input} mt-1`} inputMode="numeric" value={amount} onChange={(e) => setAmount(e.target.value.replace(/\D/g, "").slice(0, 4))} placeholder="1" />
                  <span className="mt-1 block text-[14px] text-gray-500">
                    {Number(amount) > 0 ? `Costs ${n.toLocaleString()} points` : `1 credit = ${m.points_per_credit.toLocaleString()} points`}
                    <button type="button" className="ml-2 text-brand-400 hover:underline" onClick={() => setAmount(String(Math.min(1000, Math.floor(w.balance / m.points_per_credit))))}>Max</button>
                  </span>
                </label>
                <div className="rounded-[4px] bg-deep p-3 text-[14px] text-gray-500">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src="/credits-logo.png" alt="FlyDollar Credits" className="mb-2 h-7 w-auto" />
                  Use credits to play the FlyDollar game. After the admin approves, a code appears in your Profile. Press <b className="text-ink">Redeem</b> there to add the credits.
                </div>
              </div>
            )}
            {m && !isCredits && !isGift && (
              <div className="grid max-w-[880px] gap-4 sm:grid-cols-2">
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
            {m && !isGift && w.balance < min && <p className="text-[13px] text-amber-300">You need {Math.ceil(min - w.balance).toLocaleString()} more points for {m.name}.</p>}
            {isGift && (
              <button disabled={busy || !card} className="fd-btn px-5 py-2.5 text-[15px] disabled:opacity-50">
                {busy ? "One moment…" : card ? `Redeem for ${card.points.toLocaleString()} points` : "Choose an amount"}
              </button>
            )}
            {m && !isGift && (
              <button disabled={busy || !can || !ready} className="fd-btn px-5 py-2.5 text-[15px] disabled:opacity-50">
                {isCredits ? "Get FlyDollar Credits" : "Request cash out"}
              </button>
            )}
          </form>
        )}
      </section>
      {gift && <GiftResult m={gift.m} r={gift.r} onClose={() => setGift(null)} />}
    </AppShell>
  );
}

/** The claim code, or "Declined" like a card payment. */
function GiftResult({ m, r, onClose }: { m: Method; r: Gift; onClose: () => void }) {
  const badge = <PayoutBadge name={m.name} logo={m.logo} className="!h-[38px] !w-auto !border-0 !bg-transparent !px-0" />;
  if (r.declined !== undefined)
    return (
      <Dialog label="Declined" onClose={onClose}>
        <div className="flex">{badge}</div>
        <h2 className="mt-4 text-[22px] leading-tight text-[#FFB3BA]">Declined</h2>
        <p className="mt-2 text-gray-700">{r.declined} No points were taken.</p>
        {r.short
          ? <Link href="/home" className="fd-btn mt-5 block w-full py-2.5 text-center text-[15px]">Earn more points</Link>
          : <button type="button" onClick={onClose} className="fd-btn mt-5 w-full py-2.5 text-[15px]">Close</button>}
      </Dialog>
    );
  return (
    <Dialog label="Your gift card" onClose={onClose}>
      <div className="flex">{badge}</div>
      <h2 className="mt-4 text-[22px] leading-tight">Your {r.face} gift card is ready</h2>
      <div className="mt-4"><CopyCode code={r.code} /></div>
      <p className="mt-3 text-gray-700">The code is also saved in your Profile.</p>
      <Link href="/profile" className="fd-btn mt-5 block w-full py-2.5 text-center text-[15px]">Open Profile</Link>
    </Dialog>
  );
}
