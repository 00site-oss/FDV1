"use client";

import React, { useState } from "react";
import Link from "next/link";
import CopyCode from "./CopyCode";
import Dialog from "./Dialog";
import PayoutBadge from "./PayoutBadge";
import { api } from "@/lib/client";
import { useAuth } from "./providers/AuthProvider";

export type Order = {
  name: string; logo: string; points: number;
  gets: string; // "$2.50 in Litecoin"
  to?: string; // where it's sent
  body: Record<string, unknown>; // for /api/wallet/withdraw
  credits?: boolean;
};
type Answer = { id?: number; code?: string; face?: string; sent?: { ltc: string }; declined?: string; short?: boolean };
type Step = { at: "card" } | { at: "checking" } | { at: "approved"; r: Answer } | { at: "declined"; why: string; short?: boolean } | { at: "unclear" };

const field = "mt-1 h-11 w-full px-3 font-mono text-[16px] text-ink outline-none fd-field";
const group = (v: string, sizes: number[], by: string) => {
  let left = v.replace(/\D/g, "").slice(0, sizes.reduce((a, b) => a + b, 0));
  const out: string[] = [];
  for (const s of sizes) { if (left) out.push(left.slice(0, s)); left = left.slice(s); }
  return out.join(by);
};

/** Paying for a cash-out: enter the game card, "Validation in progress", then Approved or Declined, as the server decided. */
export default function Checkout({ order, onClose, onDone }: { order: Order; onClose: () => void; onDone: () => Promise<unknown> }) {
  const { card, money } = useAuth();
  const [step, setStep] = useState<Step>({ at: "card" });
  const [number, setNumber] = useState("");
  const [exp, setExp] = useState("");
  const [pin, setPin] = useState("");
  const filled = !card || (number.length === 19 && exp.length === 8 && pin.length === 4);

  const pay = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!filled) return;
    setStep({ at: "checking" });
    const shown = new Promise((r) => setTimeout(r, 1800)); // long enough to read
    let next: Step;
    try {
      const r = await api<Answer>("/api/wallet/withdraw", { body: { ...order.body, card: card ? { number, exp, pin } : undefined } });
      next = r.declined !== undefined ? { at: "declined", why: r.declined, short: r.short } : { at: "approved", r };
    } catch (x) {
      const { status, message } = x as Error & { status?: number };
      next = status && status < 500 ? { at: "declined", why: message } : { at: "unclear" }; // no clear answer: it may have gone through
    }
    await shown;
    setPin("");
    setStep(next);
    onDone().catch(() => {});
  };

  const badge = <div className="flex pr-10"><PayoutBadge name={order.name} logo={order.logo} className="!h-[38px] !w-auto !border-0 !bg-transparent !px-0" /></div>;

  if (step.at === "checking")
    return (
      <Dialog label="Validation in progress">
        <div role="status" className="flex flex-col items-center py-8 text-center">
          <span aria-hidden className="h-14 w-14 animate-spin rounded-full border-[3px] border-line border-t-glow-gold motion-reduce:animate-none" />
          <h2 className="mt-5 text-[20px] uppercase leading-tight tracking-[.02em]">Validation in progress</h2>
          <p className="mt-1.5 text-gray-700">{card ? "Checking your card and balance." : "Checking your balance."} Please keep this page open.</p>
        </div>
      </Dialog>
    );

  if (step.at === "approved") {
    const { r } = step;
    return (
      <Dialog label="Approved" onClose={onClose}>
        {badge}
        <h2 className="mt-4 text-[26px] uppercase leading-tight tracking-[.02em] text-emerald-400">Approved</h2>
        {r.code ? (
          <>
            <p className="mt-1 text-gray-700">Your {r.face} gift card is ready. The code is also saved in your Profile.</p>
            <div className="mt-4"><CopyCode code={r.code} /></div>
          </>
        ) : (
          <p className="mt-1 text-gray-700">
            {order.credits ? `Request #${r.id} is in. Once the admin approves it, your code shows in your Profile. Press Redeem there to add the credits.`
              : r.sent ? `${r.sent.ltc} LTC is on its way to your wallet. It can take a few minutes to arrive.`
              : `Request #${r.id} is in. We check it and then pay you. You can follow it in your Profile.`}
          </p>
        )}
        <Link href="/profile.cgi" className="fd-btn mt-5 block w-full py-2.5 text-[15px]">Open Profile</Link>
      </Dialog>
    );
  }

  if (step.at === "declined")
    return (
      <Dialog label="Declined" onClose={onClose}>
        {badge}
        <h2 className="mt-4 text-[26px] uppercase leading-tight tracking-[.02em] text-[#FF8A96]">Declined</h2>
        <p className="mt-1 text-gray-700">{step.why} No points were taken.</p>
        {step.short
          ? <Link href="/home.cgi" className="fd-btn mt-5 block w-full py-2.5 text-[15px]">Earn more points</Link>
          : <button type="button" onClick={() => setStep({ at: "card" })} className="fd-btn mt-5 w-full py-2.5 text-[15px]">Try again</button>}
      </Dialog>
    );

  if (step.at === "unclear")
    return (
      <Dialog label="No answer" onClose={onClose}>
        {badge}
        <h2 className="mt-4 text-[22px] leading-tight">We didn&apos;t get an answer</h2>
        <p className="mt-1 text-gray-700">Your request may have gone through. Look at your requests in your Profile before you try again.</p>
        <Link href="/profile.cgi" className="fd-btn mt-5 block w-full py-2.5 text-[15px]">Open Profile</Link>
      </Dialog>
    );

  return (
    <Dialog label="Confirm your cash out" onClose={onClose}>
      {badge}
      <p className="mt-3 text-[20px] font-bold leading-tight">{order.gets}</p>
      <p className="mt-1 break-words text-gray-700">For {order.points.toLocaleString()} points ({money(order.points, true)}){order.to && <>, sent to <b className="break-all text-ink">{order.to}</b></>}</p>
      <form onSubmit={pay} autoComplete="off" className="mt-4 border-t border-line pt-4">
        {card && (
          <>
            <h2 className="text-[16px]">Pay with your Virtual Game Card</h2>
            <label className="mt-3 block font-medium">Card number
              <input className={field} value={number} onChange={(e) => setNumber(group(e.target.value, [4, 4, 4, 4], " "))} inputMode="numeric" autoComplete="off" name="vgc-number" placeholder="0012 0000 0000 0000" />
            </label>
            <div className="mt-3 grid grid-cols-2 gap-3">
              <label className="block font-medium">EXP date
                <input className={field} value={exp} onChange={(e) => setExp(group(e.target.value, [2, 2, 2], "/"))} inputMode="numeric" autoComplete="off" name="vgc-exp" placeholder="MM/DD/YY" />
              </label>
              <label className="block font-medium">PIN
                <input className={`${field} [-webkit-text-security:disc]`} value={pin} onChange={(e) => setPin(e.target.value.replace(/\D/g, "").slice(0, 4))} inputMode="numeric" autoComplete="off" name="vgc-pin" placeholder="4 digits" />
              </label>
            </div>
            <p className="mt-2 text-[13px] text-gray-600">Press Show details on your card to see these. Never enter a bank card here.</p>
          </>
        )}
        <button disabled={!filled} className="fd-btn mt-4 w-full py-2.5 text-[15px] disabled:opacity-50">Redeem {order.points.toLocaleString()} points</button>
      </form>
    </Dialog>
  );
}
