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
  history: { id: number; delta: number; reason: string; kind: string; created_at: string; arrives: string | null }[];
};

const usd = (c: number) => `$${(c / 100).toFixed(2)}`;

const when = (at: string) => new Date(at).toLocaleString([], { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });
const FIRST = 6; // rows before "Show all"

/** On Account: points history, cash-out requests and gift cards with their claim codes, one tab each. */
export default function MemberRecords() {
  const { refresh } = useAuth();
  const [w, setW] = useState<Data | null>(null);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [tab, setTab] = useState<"points" | "cash" | "cards">("points");
  const [all, setAll] = useState(false);

  const load = useCallback(async () => setW(await api<Data>("/api/wallet")), []);
  useEffect(() => { load().catch(() => {}); }, [load]);

  if (!w) return <div aria-label="Loading" className="fd-panel h-[260px] animate-pulse" />;

  // the number on a tab, so a code or an open request isn't overlooked
  const todo = w.withdrawals.filter((x) => (x.code && !x.code_used) || x.status === "pending").length;
  const tabs = [
    { id: "points" as const, label: "Points", n: 0, rows: w.history.length },
    { id: "cash" as const, label: "Cash-outs", n: todo, rows: w.withdrawals.length },
    ...(w.giftCards.length ? [{ id: "cards" as const, label: "Gift cards", n: 0, rows: w.giftCards.length }] : []),
  ];
  const rows = tabs.find((t) => t.id === tab)!.rows;
  const cut = <T,>(list: T[]) => (all ? list : list.slice(0, FIRST));
  const TONE: Record<string, string> = { paid: "text-emerald-400", rejected: "text-red-400" };

  const redeem = async (code: string) => {
    setBusy(true);
    setMsg(null);
    try {
      const r = await api<{ credits: number }>("/api/bonus", { body: { code } });
      setMsg({ ok: true, text: `+${r.credits.toLocaleString()} BNDBUX Credits added. The game is ready.` });
      await Promise.all([load(), refresh()]);
    } catch (e) {
      setMsg({ ok: false, text: (e as Error).message });
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="fd-panel p-4">
      <h2 className="sr-only">History</h2>
      <div role="tablist" aria-label="History" className="flex gap-1 rounded-full bg-deep p-1">
        {tabs.map((t) => (
          <button key={t.id} type="button" role="tab" aria-selected={tab === t.id} onClick={() => { setTab(t.id); setAll(false); }} className={`flex min-h-[36px] flex-1 items-center justify-center gap-1.5 rounded-full text-[13px] font-semibold transition-colors ${tab === t.id ? "bg-panel-on text-ink" : "text-gray-600 hover:text-ink"}`}>
            {t.label}{t.n > 0 && <span className="rounded-full bg-amber-300 px-1.5 text-[11px] leading-[17px] text-gold-ink">{t.n}</span>}
          </button>
        ))}
      </div>
      {msg && <p role="status" className={`mt-3 text-[13px] ${msg.ok ? "text-gold" : "text-red-300"}`}>{msg.text}</p>}

      <ul role="tabpanel" className="mt-2 divide-y divide-line">
        {rows === 0 && <li className="py-4 text-center text-gray-600">Nothing yet. <Link href={tab === "cash" ? "/wallet.cgi" : "/home.cgi"} className="text-brand-400 hover:underline">{tab === "cash" ? "Cash out" : "Start earning"}</Link></li>}
        {tab === "points" && cut(w.history).map((h) => (
          <li key={h.id} className="flex items-center justify-between gap-3 py-2.5">
            <span className="min-w-0"><span className="block truncate">{h.reason}</span><span className="text-[12px] text-gray-500">{when(h.created_at)}{h.arrives && <span className="text-amber-300">, arrives {when(h.arrives)}</span>}</span></span>
            <b className={`shrink-0 tabular-nums ${h.arrives ? "text-amber-300" : h.delta >= 0 ? "text-emerald-400" : "text-red-400"}`}>{h.delta >= 0 ? "+" : ""}{h.delta.toLocaleString()}</b>
          </li>
        ))}
        {tab === "cash" && cut(w.withdrawals).map((x) => (
          <li key={x.id} className="py-2.5">
            <div className="flex items-center justify-between gap-3">
              <span className="min-w-0"><span className="block truncate">{x.method_name}</span><span className="text-[12px] text-gray-500">#{x.id}, {when(x.created_at)}, {x.points.toLocaleString()} points</span></span>
              <span className="shrink-0 text-right"><b className="block tabular-nums">{x.credits > 0 ? `${x.credits.toLocaleString()} credit${x.credits === 1 ? "" : "s"}` : usd(x.usd_cents)}</b><span className={`text-[12px] font-semibold capitalize ${TONE[x.status] ?? "text-amber-300"}`}>{x.status}</span></span>
            </div>
            {x.note && <p className="mt-1 break-words text-[13px] text-gray-500">{x.note}{x.tx_url && <> <a href={x.tx_url} target="_blank" rel="noopener noreferrer" className="text-brand-400 hover:underline">Transaction</a></>}</p>}
            {x.code && (
              <p className="mt-1.5 flex flex-wrap items-center gap-2">
                <code className="break-all rounded bg-deep px-2 py-0.5 font-mono text-[13px] font-bold text-amber-200">{x.code}</code>
                {x.code_used
                  ? <Link href="/game.cgi" className="text-[13px] font-bold text-emerald-400 hover:underline">Redeemed. Play</Link>
                  : <button type="button" disabled={busy} onClick={() => redeem(x.code!)} className="fd-btn px-4 py-1 text-[13px]">Redeem</button>}
              </p>
            )}
          </li>
        ))}
        {tab === "cards" && cut(w.giftCards).map((g) => (
          <li key={g.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 py-3">
            <PayoutBadge name={g.method_name} logo={g.logo} className="!h-9 !w-[116px] !justify-start !border-0 !bg-transparent !px-0" />
            <span className="flex-1"><b className="block">{money(g.amount_cents, g.currency)}</b><span className="text-[12px] text-gray-500">{when(g.created_at)}, {g.points.toLocaleString()} points</span></span>
            <div className="w-full"><CopyCode code={g.code} /></div>
          </li>
        ))}
      </ul>
      {!all && rows > FIRST && <button type="button" onClick={() => setAll(true)} className="mt-1 w-full py-2 text-[13px] font-semibold text-brand-400 hover:underline">Show all {rows}</button>}
    </section>
  );
}
