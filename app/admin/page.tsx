"use client";

import React, { useCallback, useEffect, useState } from "react";
import AppShell from "@/components/AppShell";
import { api } from "@/lib/client";
import { HAIR, type Act, type SectionProps } from "@/components/admin/ui";
import Offerwalls from "@/components/admin/Offerwalls";
import CashOuts from "@/components/admin/CashOuts";
import Support, { type Thread } from "@/components/admin/Support";
import PayoutOptions from "@/components/admin/PayoutOptions";
import BonusCodes from "@/components/admin/BonusCodes";
import GameAdmin from "@/components/admin/GameAdmin";
import QuizAdmin from "@/components/admin/QuizAdmin";
import Certificate from "@/components/admin/Certificate";
import GameCards from "@/components/admin/GameCards";
import Ranks from "@/components/admin/Ranks";
import Users, { needsReview } from "@/components/admin/Users";
import { Conversions, Postbacks } from "@/components/admin/Records";

type Section = { id: string; label: string; View: (p: SectionProps) => React.ReactNode };

/** The menu: daily work first, set-up last. */
const MENU: { title: string; items: Section[] }[] = [
  { title: "Members", items: [
    { id: "cash-outs", label: "Cash-outs", View: CashOuts },
    { id: "support", label: "Support", View: Support },
    { id: "users", label: "Users", View: Users },
    { id: "ranks", label: "Ranks", View: Ranks },
    { id: "cards", label: "Game cards", View: GameCards },
  ] },
  { title: "Earnings", items: [
    { id: "offerwalls", label: "Offerwalls", View: Offerwalls },
    { id: "conversions", label: "Conversions", View: Conversions },
    { id: "postbacks", label: "Postback log", View: Postbacks },
  ] },
  { title: "Set-up", items: [
    { id: "quiz", label: "Sign-up quiz", View: QuizAdmin },
    { id: "payouts", label: "Payout options", View: PayoutOptions },
    { id: "codes", label: "Bonus codes", View: BonusCodes },
    { id: "certificate", label: "Authenticity", View: Certificate },
    { id: "game", label: "Game", View: GameAdmin },
  ] },
];
const ALL = MENU.flatMap((g) => g.items);

export default function AdminPage() {
  const [id, setId] = useState("cash-outs");
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [tick, setTick] = useState(0);
  const [todo, setTodo] = useState<Record<string, number>>({}); // things waiting for the admin

  // the open section is in the address, so reloading or going back keeps it
  useEffect(() => {
    const read = () => { const h = location.hash.slice(1); setId(ALL.some((s) => s.id === h) ? h : "cash-outs"); };
    read();
    window.addEventListener("hashchange", read);
    return () => window.removeEventListener("hashchange", read);
  }, []);
  const open = (next: string) => { setMsg(null); location.hash = next; };

  const act: Act = useCallback(async (fn) => {
    setMsg(null);
    try {
      const t = await fn();
      if (t) setMsg({ ok: true, text: t });
      setTick((x) => x + 1);
      return true;
    } catch (e) {
      setMsg({ ok: false, text: (e as Error).message });
      return false;
    }
  }, []);

  useEffect(() => {
    if (!msg?.ok) return;
    const t = setTimeout(() => setMsg(null), 6000);
    return () => clearTimeout(t);
  }, [msg]);

  useEffect(() => {
    const count = () => {
      api<{ withdrawals: { status: string }[] }>("/api/admin/withdrawals").then((d) => setTodo((x) => ({ ...x, "cash-outs": d.withdrawals.filter((w) => w.status === "pending").length }))).catch(() => {});
      api<{ users: Parameters<typeof needsReview>[0][] }>("/api/admin/users").then((d) => setTodo((x) => ({ ...x, users: d.users.filter(needsReview).length }))).catch(() => {});
      api<{ threads: Thread[] }>("/api/admin/support").then((d) => setTodo((x) => ({ ...x, support: d.threads.filter((t) => t.waiting).length }))).catch(() => {});
    };
    count();
    const t = setInterval(count, 30000);
    return () => clearInterval(t);
  }, [tick]);

  const { View } = ALL.find((s) => s.id === id)!;

  return (
    <AppShell admin>
      <div className="md:grid md:grid-cols-[160px_minmax(0,1fr)] md:gap-6">
        <nav aria-label="Admin" className={`hidden border-r ${HAIR} pr-4 md:block`}>
          <div className="sticky top-[73px] space-y-5">
            {MENU.map((g) => (
              <div key={g.title}>
                <p className="mb-1 px-2.5 text-[12px] text-gray-500">{g.title}</p>
                {g.items.map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    aria-current={s.id === id ? "page" : undefined}
                    onClick={() => open(s.id)}
                    className={`flex w-full items-center justify-between rounded-[8px] border px-2.5 py-1.5 text-left font-medium transition-colors ${s.id === id ? "fd-on text-ink" : "border-transparent text-gray-700 hover:bg-deep hover:text-ink"}`}
                  >
                    {s.label}
                    {!!todo[s.id] && <span className="rounded-full bg-brand-600 px-1.5 text-[12px] font-semibold leading-[18px] text-white">{todo[s.id]}</span>}
                  </button>
                ))}
              </div>
            ))}
          </div>
        </nav>

        <select aria-label="Admin section" value={id} onChange={(e) => open(e.target.value)} className="mb-4 h-11 w-full px-3 text-[16px] font-semibold fd-field md:hidden">
          {MENU.map((g) => (
            <optgroup key={g.title} label={g.title}>
              {g.items.map((s) => <option key={s.id} value={s.id}>{s.label}{todo[s.id] ? ` (${todo[s.id]})` : ""}</option>)}
            </optgroup>
          ))}
        </select>

        <div className="min-h-[480px] min-w-0"><View act={act} tick={tick} /></div>
      </div>

      {msg && (
        <div role={msg.ok ? "status" : "alert"} className={`fixed bottom-[76px] left-4 right-4 z-40 flex items-start gap-3 px-4 py-3 fd-pop md:bottom-6 md:left-auto md:right-6 md:max-w-[420px] ${msg.ok ? "!border-gold-note/70 text-gold" : "!border-[#FF6B7A]/70 text-[#FFB3BC]"}`}>
          <p className="min-w-0 flex-1 break-words font-medium">{msg.text}</p>
          <button type="button" onClick={() => setMsg(null)} className="font-semibold underline">Close</button>
        </div>
      )}
    </AppShell>
  );
}
