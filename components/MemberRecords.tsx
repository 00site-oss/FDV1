"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { api } from "@/lib/client";
import CopyCode from "@/components/CopyCode";
import PayoutBadge from "@/components/PayoutBadge";
import { money } from "@/lib/money";
import { useAuth } from "@/components/providers/AuthProvider";

type Data = {
  withdrawals: { id: number; method_name: string; points: number; usd_cents: number; account: string; status: string; note: string | null; created_at: string; credits: number; code: string | null; code_used: boolean; tx_url: string }[];
  giftCards: { id: number; method_name: string; logo: string; points: number; created_at: string; code: string; amount_cents: number; currency: string }[];
  history: { id: number; delta: number; reason: string; kind: string; created_at: string }[];
};

const usd = (c: number) => `$${(c / 100).toFixed(2)}`;

/** On Profile: the member's gift cards with their claim codes, cash-out requests and points history, as drop-downs. */
export default function MemberRecords() {
  const { refresh } = useAuth();
  const [w, setW] = useState<Data | null>(null);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => setW(await api<Data>("/api/wallet")), []);
  useEffect(() => { load().catch(() => {}); }, [load]);

  if (!w) return <div aria-label="Loading" className="h-[116px] animate-pulse rounded-[4px] bg-panel-dark" />;

  // shown on the closed drop-down, so a code or an open request isn't overlooked
  const codes = w.withdrawals.filter((x) => x.code && !x.code_used).length;
  const waiting = w.withdrawals.filter((x) => x.status === "pending").length;
  const requestHint = codes ? `${codes} code${codes === 1 ? "" : "s"} to redeem` : waiting ? `${waiting} pending` : undefined;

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
    <div>
      {msg && <p role="status" className={`px-3 py-2.5 text-[14px] md:px-4 ${msg.ok ? "bg-pine text-gold" : "bg-[#7A1526]/70 text-[#FFD5DA]"}`}>{msg.text}</p>}
      {w.giftCards.length > 0 && (
        <Drop title="Your gift cards" open>
          <ul className="fd-scroll max-h-[420px] divide-y divide-line overflow-y-auto">
            {w.giftCards.map((g) => (
              <li key={g.id} className="flex flex-wrap items-center gap-x-5 gap-y-2 py-3 first:pt-0 last:pb-0">
                <PayoutBadge name={g.method_name} logo={g.logo} className="!h-9 !w-[116px] !justify-start !border-0 !bg-transparent !px-0" />
                <span className="flex-1">
                  <b className="block">{money(g.amount_cents, g.currency)}</b>
                  <span className="block whitespace-nowrap text-[13px] text-gray-600">{g.points.toLocaleString()} points, {new Date(g.created_at).toLocaleDateString(undefined, { month: "short", day: "numeric" })}</span>
                </span>
                <div className="w-full sm:w-[290px]"><CopyCode code={g.code} /></div>
              </li>
            ))}
          </ul>
        </Drop>
      )}
      {w.withdrawals.length > 0 && (
        <Drop title="Your cash-out requests" hint={requestHint}>
          <div className="overflow-x-auto">
            <table className="w-full text-[14px]">
              <thead className="text-left text-[14px] text-gray-500">
                <tr><th className="py-2 pr-3 font-medium max-sm:hidden">#</th><th className="py-2 pr-3 font-medium">Date</th><th className="pr-3 font-medium">Option</th><th className="pr-3 font-medium max-sm:hidden">Points</th><th className="pr-3 font-medium">Amount</th><th className="font-medium">Status</th></tr>
              </thead>
              <tbody className="divide-y divide-line">
                {w.withdrawals.map((x) => (
                  <tr key={x.id} className="align-top">
                    <td className="whitespace-nowrap py-2 pr-5 text-gray-500 max-sm:hidden">{x.id}</td>
                    <td className="whitespace-nowrap py-2 pr-3 sm:pr-5">{new Date(x.created_at).toLocaleDateString(undefined, { month: "short", day: "numeric" })}</td>
                    <td className="py-2 pr-3 sm:whitespace-nowrap sm:pr-5">{x.method_name}</td>
                    <td className="whitespace-nowrap py-2 pr-5 max-sm:hidden">{x.points.toLocaleString()}</td>
                    <td className="whitespace-nowrap py-2 pr-3 sm:pr-5">{x.credits > 0 ? `${x.credits.toLocaleString()} credit${x.credits === 1 ? "" : "s"}` : usd(x.usd_cents)}</td>
                    <td className="py-2">
                      <span className={`rounded-full px-2 py-0.5 text-[14px] font-semibold ${x.status === "paid" ? "bg-emerald-500/10 text-emerald-400" : x.status === "rejected" ? "bg-[#7A1526]/60 text-[#FFB3BA]" : "bg-amber-500/10 text-amber-300"}`}>{x.status}</span>
                      {x.note && <span className="break-words text-[13px] text-gray-500 max-sm:mt-1 max-sm:block sm:ml-2">{x.note}{x.tx_url && <> <a href={x.tx_url} target="_blank" rel="noopener noreferrer" className="text-brand-400 hover:underline">Transaction</a></>}</span>}
                      {x.code && (
                        <span className="mt-1.5 flex flex-wrap items-center gap-2">
                          <code className="rounded bg-black/30 px-1.5 py-0.5 break-all sm:px-2 font-mono text-[11px] font-bold text-amber-200 sm:text-[14px]">{x.code}</code>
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
                <span className={`shrink-0 font-semibold ${h.delta >= 0 ? "text-emerald-400" : "text-[#FFB3BA]"}`}>
                  {h.delta >= 0 ? "+" : ""}{h.delta.toLocaleString()}
                </span>
              </li>
            ))}
          </ul>
        )}
      </Drop>
    </div>
  );
}

/** A section that stays closed until it's opened (unless `open`). The hint shows what's waiting inside. */
function Drop({ title, hint, open, children }: { title: string; hint?: string; open?: boolean; children: React.ReactNode }) {
  return (
    <details open={open} className="group border-b border-[#396591]/70 bg-deep">
      <summary className="flex cursor-pointer list-none items-center gap-3 gl-title !border-x-0 !border-y-0 px-3 py-2 md:px-4 transition-colors hover:text-gold [&::-webkit-details-marker]:hidden">
        <h2 className="min-w-0 flex-1 text-[17px] leading-tight">{title}</h2>
        {hint && <span className="text-[13px] font-semibold text-amber-300">{hint}</span>}
        <svg viewBox="0 0 24 24" aria-hidden className="h-5 w-5 shrink-0 text-gray-800 transition-transform group-open:rotate-180" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M6 9l6 6 6-6" /></svg>
      </summary>
      <div className="px-3 py-3 md:px-4">{children}</div>
    </details>
  );
}
