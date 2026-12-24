"use client";

import React, { useEffect, useState } from "react";
import { api } from "@/lib/client";
import { money } from "@/lib/money";
import { HAIR, Loading, Status, btn, danger, input, label, num, when, type Act } from "./ui";

type Data = {
  stock: { amount_cents: number; n: number }[];
  codes: { id: number; code: string; amount_cents: number; currency: string; redeemed_at: string | null; withdrawal_id: number | null; email: string | null }[];
};

/** Claim codes of one gift card: what's left, add more, and who got which. */
export default function GiftCodes({ id, currency, rate, act, tick }: { id: number; currency: string; rate: number; act: Act; tick: number }) {
  const [d, setD] = useState<Data | null>(null);
  const [amount, setAmount] = useState("");
  const [codes, setCodes] = useState("");
  const url = `/api/admin/payout-methods/${id}/codes`;
  useEffect(() => { api<Data>(url).then(setD).catch(() => {}); }, [url, tick]);

  const cents = Math.round(Number(amount) * 100);
  const n = new Set(codes.split("\n").map((c) => c.trim()).filter(Boolean)).size;
  const add = async (e: React.FormEvent) => {
    e.preventDefault();
    const ok = await act(async () => {
      const r = await api<{ added: number; skipped: number }>(url, { body: { amount: Number(amount), codes } });
      return `${r.added} code${r.added === 1 ? "" : "s"} added.${r.skipped ? ` ${r.skipped} skipped, already on the site.` : ""}`;
    });
    if (ok) setCodes("");
  };

  return (
    <div className="space-y-5">
      <form onSubmit={add} className="grid gap-3 sm:grid-cols-[150px_minmax(0,1fr)]">
        <label className={label}>
          Amount on each card ({currency})
          <input className={`${input} mt-1`} inputMode="decimal" placeholder="5" value={amount} onChange={(e) => setAmount(e.target.value.replace(",", ".").replace(/[^\d.]/g, ""))} />
          {cents > 0 && <span className="mt-1 block text-gray-500">{money(cents, currency)} = {num(Math.ceil((cents * rate) / 100))} points</span>}
        </label>
        <label className={label}>
          Claim codes, one per line
          <textarea rows={4} spellCheck={false} autoComplete="off" className={`${input} mt-1 font-mono`} value={codes} onChange={(e) => setCodes(e.target.value)} />
        </label>
        <div className="sm:col-start-2">
          <button className={btn} disabled={!n || !(cents > 0)}>{n && cents > 0 ? `Add ${n} code${n === 1 ? "" : "s"} of ${money(cents, currency)}` : "Add codes"}</button>
        </div>
      </form>

      {!d ? <Loading /> : (
        <>
          {d.stock.length > 0 && (
            <p className="flex flex-wrap gap-x-6 gap-y-1">
              {d.stock.map((s) => <span key={s.amount_cents}><b className="font-semibold">{money(s.amount_cents, currency)}</b> <span className="text-gray-600">{num(s.n)} left</span></span>)}
            </p>
          )}
          {d.codes.length > 0 && (
            <ul className={`fd-scroll max-h-[360px] divide-y divide-line overflow-y-auto border-t ${HAIR}`}>
              {d.codes.map((c) => (
                <li key={c.id} className="flex flex-wrap items-center gap-x-5 gap-y-1 py-2.5">
                  <span className="w-[76px] font-semibold tabular-nums">{money(c.amount_cents, c.currency)}</span>
                  <code className="min-w-[150px] flex-1 break-all font-mono text-[13px]">{c.code}</code>
                  {c.redeemed_at ? (
                    <span className="text-right"><Status tone="off">Used {when(c.redeemed_at)}</Status><span className="block break-all text-[13px] text-gray-500">{c.email ?? "Deleted member"}{c.withdrawal_id ? `, #${c.withdrawal_id}` : ""}</span></span>
                  ) : (
                    <>
                      <Status tone="good">Available</Status>
                      <button type="button" className={danger} onClick={() => confirm("Remove this code? Keep a copy if you still need it.") && act(async () => { await api(url, { method: "DELETE", body: { codeId: c.id } }); return "Code removed."; })}>Remove</button>
                    </>
                  )}
                </li>
              ))}
            </ul>
          )}
        </>
      )}
    </div>
  );
}
