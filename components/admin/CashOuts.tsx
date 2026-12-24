"use client";

import React, { useEffect, useState } from "react";
import { api } from "@/lib/client";
import PayoutBadge from "@/components/PayoutBadge";
import { money } from "@/lib/money";
import { Empty, Head, Loading, Status, Tabs, btn, btn2, danger, input, list, num, usd, when, type SectionProps } from "./ui";

type Withdrawal = { id: number; method_name: string; points: number; usd_cents: number; account: string; status: string; note: string | null; created_at: string; email: string; name: string | null; credits: number; code: string | null; amount_cents: number | null; currency: string | null; logo: string; banned: boolean };

/** Requests from members: send the money, mark it paid. */
export default function CashOuts({ act, tick }: SectionProps) {
  const [rows, setRows] = useState<Withdrawal[] | null>(null);
  const [show, setShow] = useState<"todo" | "all">("todo");
  const [ask, setAsk] = useState<{ id: number; status: "paid" | "rejected"; note: string } | null>(null);
  useEffect(() => { api<{ withdrawals: Withdrawal[] }>("/api/admin/withdrawals").then((d) => setRows(d.withdrawals)).catch(() => {}); }, [tick]);

  const confirm = async (w: Withdrawal) => {
    if (!ask) return;
    const { status, note } = ask;
    const ok = await act(async () => {
      const r = await api<{ code?: string }>(`/api/admin/withdrawals/${w.id}`, { method: "PATCH", body: { status, note } });
      if (r.code) return `#${w.id} approved. Code ${r.code} is ready for the member to redeem.`;
      return status === "paid" ? `#${w.id} marked as paid.` : `#${w.id} rejected, ${num(w.points)} points returned.`;
    });
    if (ok) setAsk(null);
  };
  const shown = rows?.filter((w) => show === "all" || w.status === "pending");

  return (
    <>
      <Head title="Cash-outs" action={<Tabs value={show} onChange={setShow} options={[["todo", "To do"], ["all", "All"]]} />}>
        Send the payment yourself, then mark it paid. For FlyDollar Credits there is nothing to send: a code is made for the member. Instant gift cards are delivered by themselves and listed under All.
      </Head>
      {!shown ? <Loading /> : !shown.length ? <Empty>{show === "todo" ? "Nothing to pay right now." : "No cash-out requests yet."}</Empty> : (
        <ul className={list}>
          {shown.map((w) => (
            <li key={w.id} className="px-4 py-3">
              <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
                <PayoutBadge name={w.method_name} logo={w.credits > 0 ? "flycredits" : w.logo} className="!h-9 !w-[116px] !justify-start !border-0 !bg-transparent !px-0 [&_img]:!max-h-[30px]" />
                <div className="min-w-[180px] flex-1">
                  <p><b>{w.credits > 0 ? `${num(w.credits)} credit${w.credits === 1 ? "" : "s"}` : w.amount_cents ? money(w.amount_cents, w.currency!) : usd(w.usd_cents)}</b> <span className="text-gray-500">{num(w.points)} points, #{w.id}</span></p>
                  <p className="break-all text-gray-600">{w.name ? `${w.name}, ` : ""}{w.email}</p>
                  {w.banned && w.status === "pending" && <Status tone="bad">Suspended member</Status>}
                </div>
                <p className="min-w-[150px] flex-1 break-all">
                  {w.credits > 0 || w.amount_cents ? (w.code ? <span className="font-mono text-[13px]">{w.code}</span> : <span className="text-gray-500">Code made when paid</span>) : (
                    <>{w.account} <button type="button" onClick={() => navigator.clipboard?.writeText(w.account)} className="text-[13px] font-medium text-brand-400 hover:underline">Copy</button></>
                  )}
                  <span className="block text-[13px] text-gray-500">{when(w.created_at)}</span>
                </p>
                {w.status === "pending" ? (
                  <div className="flex gap-1">
                    <button type="button" className={btn2} onClick={() => setAsk({ id: w.id, status: "paid", note: "" })}>Mark paid</button>
                    <button type="button" className={danger} onClick={() => setAsk({ id: w.id, status: "rejected", note: "" })}>Reject</button>
                  </div>
                ) : <Status tone={w.status === "paid" ? "good" : "bad"}>{w.amount_cents ? "Delivered" : w.status === "paid" ? "Paid" : "Rejected"}</Status>}
              </div>
              {w.note && <p className="mt-1 text-[13px] text-gray-500">Note: {w.note}</p>}
              {ask?.id === w.id && w.status === "pending" && (
                <form onSubmit={(e) => { e.preventDefault(); confirm(w); }} className="mt-3 flex flex-wrap gap-2">
                  <input autoFocus value={ask.note} onChange={(e) => setAsk({ ...ask, note: e.target.value })} className={`${input} min-w-[200px] flex-1`}
                    aria-label="Note for the member" placeholder={ask.status === "paid" ? "Note for the member (optional), e.g. transaction id" : "Reason, the member sees this"} />
                  <button className={btn}>{ask.status === "paid" ? "Confirm paid" : "Reject and return points"}</button>
                  <button type="button" className={btn2} onClick={() => setAsk(null)}>Cancel</button>
                </form>
              )}
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
