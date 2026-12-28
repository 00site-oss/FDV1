"use client";

import React, { useEffect, useState } from "react";
import Dialog from "./Dialog";
import Logo from "./Logo";
import { api } from "@/lib/client";
import { useAuth } from "./providers/AuthProvider";
import { openSupport } from "./chat/dock";

type Details = { number: string; exp: string; pin: string };
/** "2027-01-01" → "01/01/27" */
export const expText = (d: string) => `${d.slice(5, 7)}/${d.slice(8, 10)}/${d.slice(2, 4)}`;
const friday = (d: string) => new Date(`${d}T12:00:00`).toLocaleDateString("en-US", { month: "long", day: "numeric" });
const STATE = {
  active: ["Active", "text-emerald-400"], inactive: ["Not active", "text-gray-600"], stopped: ["Stopped", "text-[#FF9AA5]"], blocked: ["Blocked", "text-[#FF9AA5]"],
} as const;

/** The member's Virtual Game Card on the Cash out page: the card itself, its balance, and activating, showing or cancelling it. */
export default function GameCard() {
  const { card, points, money, refresh, banned } = useAuth();
  const [d, setD] = useState<Details | null>(null); // the number, EXP and PIN while they are shown
  const [ask, setAsk] = useState<"activate" | "cancel" | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const state = card?.state;
  useEffect(() => { setD(null); setErr(""); }, [state, card?.exp, card?.last4]);
  if (!card) return null;

  const pts = (n: number) => `${n.toLocaleString()} points`;
  const run = async (fn: () => Promise<unknown>) => {
    setBusy(true);
    setErr("");
    try { await fn(); setAsk(null); } catch (e) { setErr((e as Error).message); } finally { setBusy(false); }
  };
  const act = (action: "activate" | "cancel") => run(async () => {
    try { await api("/api/card", { body: { action, fee: card.fee } }); } finally { await refresh(); }
  });
  const short = Math.ceil(card.fee - points);
  const [word, tone] = STATE[card.state];
  const number = d ? d.number.replace(/(.{4})(?=.)/g, "$1 ") : `•••• •••• •••• ${card.last4}`;

  return (
    <section aria-label="Your Virtual Game Card" className="mb-4 grid items-center gap-x-6 gap-y-4 p-4 fd-glass fd-gold md:grid-cols-[320px_minmax(0,1fr)] md:p-5">
      <div className={`mx-auto flex aspect-[1.586] w-full max-w-[320px] flex-col justify-between overflow-hidden !rounded-[16px] border-[#F0566A]/50 p-4 fd-pop ${card.state === "active" ? "" : "saturate-50"}`}>
        <div className="flex items-start justify-between gap-3">
          <Logo className="w-[104px]" />
          <span className={`text-[12px] font-bold ${tone}`}>{word}</span>
        </div>
        <p className="whitespace-nowrap font-mono text-[19px] font-bold tracking-[.02em] min-[360px]:text-[21px]">{number}</p>
        <div className="flex items-end justify-between gap-3">
          <span className="text-[12px] font-semibold leading-tight text-gray-600">Virtual<br />Game Card</span>
          <dl className="flex gap-4 text-[12px]">
            <div><dt className="text-gray-600">EXP date</dt><dd className="font-mono text-[14px] font-bold">{card.exp ? expText(card.exp) : "--/--/--"}</dd></div>
            <div><dt className="text-gray-600">PIN</dt><dd className="font-mono text-[14px] font-bold">{d ? d.pin : "••••"}</dd></div>
          </dl>
        </div>
      </div>

      <div className="min-w-0">
        <h2 className="text-[14px] text-gray-700">Card balance</h2>
        <p className={`font-head text-[30px] font-bold leading-tight tabular-nums ${points < 0 ? "text-[#FF9AA5]" : ""}`}>{money(points)}</p>
        <p className="tabular-nums text-gray-600">{Math.floor(points).toLocaleString()} points</p>
        <div className="mt-2.5 text-gray-700">
          {card.state === "inactive" && <p>You need this card to cash out. Activating costs {card.fee ? `${pts(card.fee)} (${money(card.fee, true)})` : "nothing with your rank"}. {short > 0 && <b className="text-gold">You need {pts(short)} more.</b>}</p>}
          {card.state === "active" && <p>Renews on Friday, {friday(card.exp!)}{card.renewal > 0 && ` for ${pts(card.renewal)} (${money(card.renewal, true)})`}.</p>}
          {card.state === "stopped" && <p>You didn&apos;t have {pts(card.renewal)} for the renewal, so your balance is below zero. Earn {pts(Math.ceil(-points))} and the card works again by itself. There are no more fees until then.</p>}
          {card.state === "blocked" && <p>You can&apos;t use this card. <button type="button" onClick={openSupport} className="font-semibold text-brand-400 hover:underline">Write to Support</button></p>}
        </div>
        {!banned && (card.state === "active" || card.state === "stopped" || card.state === "inactive") && (
          <div className="mt-3 flex flex-wrap items-center gap-2">
            {card.state === "inactive" && <button type="button" disabled={short > 0} onClick={() => setAsk("activate")} className="fd-btn px-5 py-2 disabled:opacity-50">Activate card</button>}
            {card.state !== "inactive" && <button type="button" disabled={busy} onClick={() => (d ? setD(null) : run(async () => setD(await api<Details>("/api/card"))))} className="fd-btn-line px-4 py-1.5">{d ? "Hide details" : "Show details"}</button>}
            {card.state !== "inactive" && <button type="button" onClick={() => setAsk("cancel")} className="px-2 py-1.5 text-gray-600 hover:text-ink hover:underline">Cancel card</button>}
          </div>
        )}
        {err && !ask && <p role="alert" className="mt-2 text-[#FF9AA5]">{err}</p>}
      </div>

      {ask && (
        <Dialog label={ask === "activate" ? "Activate your card" : "Cancel your card"} onClose={busy ? undefined : () => { setAsk(null); setErr(""); }}>
          {ask === "activate" ? (
            <>
              <h2 className="pr-8 text-[20px] leading-tight">Activate your Virtual Game Card</h2>
              <dl className="mt-4 divide-y divide-line border-y border-line">
                <Line k="Now" v={card.fee ? `${pts(card.fee)} (${money(card.fee, true)})` : "Free"} />
                <Line k="Every Friday" v={card.renewal ? `${pts(card.renewal)} (${money(card.renewal, true)})` : "Free"} />
                <Line k="Balance after activating" v={`${Math.floor(points - card.fee).toLocaleString()} points`} />
              </dl>
              <p className="mt-3 text-gray-700">The first renewal is on the first Friday at least 5 days from now. {card.renewal > 0 && "It's also taken when you aren't here. If you don't have enough points then, your balance goes below zero once and the card stops. "}You can cancel the card any time. The activation fee isn&apos;t returned.</p>
              {err && <p role="alert" className="mt-3 text-[#FF9AA5]">{err}</p>}
              <button type="button" disabled={busy} onClick={() => act("activate")} className="fd-btn mt-4 w-full py-2.5 text-[15px] disabled:opacity-50">{busy ? "One moment…" : card.fee ? `Activate for ${pts(card.fee)}` : "Activate for free"}</button>
            </>
          ) : (
            <>
              <h2 className="pr-8 text-[20px] leading-tight">Cancel your card?</h2>
              <p className="mt-2 text-gray-700">There are no more Friday renewals. You keep your points{points < 0 ? ", and what you owe stays" : ""}. To cash out again you have to pay the activation fee again.</p>
              {err && <p role="alert" className="mt-3 text-[#FF9AA5]">{err}</p>}
              <div className="mt-4 grid grid-cols-2 gap-2">
                <button type="button" disabled={busy} onClick={() => setAsk(null)} className="fd-btn-line py-2.5">Keep card</button>
                <button type="button" disabled={busy} onClick={() => act("cancel")} className="fd-btn py-2.5 disabled:opacity-50">{busy ? "One moment…" : "Cancel card"}</button>
              </div>
            </>
          )}
        </Dialog>
      )}
    </section>
  );
}

const Line = ({ k, v }: { k: string; v: string }) => <div className="flex justify-between gap-4 py-2.5"><dt className="text-gray-700">{k}</dt><dd className="text-right font-semibold tabular-nums">{v}</dd></div>;
