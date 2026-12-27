"use client";

import React, { useCallback, useEffect, useState } from "react";
import AppShell from "@/components/AppShell";
import { SideInside, sideLook } from "@/components/NavTabs";
import { api } from "@/lib/client";
import { type Act, type SectionProps } from "@/components/admin/ui";
import Offerwalls from "@/components/admin/Offerwalls";
import CashOuts from "@/components/admin/CashOuts";
import Support, { type Thread } from "@/components/admin/Support";
import PayoutOptions from "@/components/admin/PayoutOptions";
import BonusCodes from "@/components/admin/BonusCodes";
import GameAdmin from "@/components/admin/GameAdmin";
import QuizAdmin from "@/components/admin/QuizAdmin";
import Certificate from "@/components/admin/Certificate";
import Ranks from "@/components/admin/Ranks";
import Users, { needsReview } from "@/components/admin/Users";
import { Conversions, Postbacks } from "@/components/admin/Records";

type Section = { id: string; icon: string; label: string; View: (p: SectionProps) => React.ReactNode };

/** The menu: daily work first, set-up last. */
const MENU: { title: string; items: Section[] }[] = [
  { title: "Members", items: [
    { id: "cash-outs", icon: "cash", label: "Cash-outs", View: CashOuts },
    { id: "support", icon: "chat", label: "Support", View: Support },
    { id: "users", icon: "profile", label: "Users", View: Users },
    { id: "ranks", icon: "badge", label: "Ranks", View: Ranks },
  ] },
  { title: "Earnings", items: [
    { id: "offerwalls", icon: "offers", label: "Offerwalls", View: Offerwalls },
    { id: "conversions", icon: "coins", label: "Conversions", View: Conversions },
    { id: "postbacks", icon: "surveys", label: "Postback log", View: Postbacks },
  ] },
  { title: "Set-up", items: [
    { id: "quiz", icon: "how", label: "Sign-up quiz", View: QuizAdmin },
    { id: "payouts", icon: "paid", label: "Payout options", View: PayoutOptions },
    { id: "codes", icon: "rewards", label: "Bonus codes", View: BonusCodes },
    { id: "certificate", icon: "admin", label: "Authenticity", View: Certificate },
    { id: "game", icon: "game", label: "Game", View: GameAdmin },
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
    <AppShell
      admin
      side={ALL.map((s) => (
        <button key={s.id} type="button" aria-current={s.id === id ? "page" : undefined} onClick={() => open(s.id)} className={`${sideLook(s.id === id)} !h-[42px]`}>
          <SideInside icon={s.icon} label={s.label} />
          {!!todo[s.id] && <span className="rounded-[2px] bg-brand-600 px-1.5 text-[12px] font-semibold leading-[18px] text-white">{todo[s.id]}</span>}
        </button>
      ))}
    >
      <select aria-label="Admin section" value={id} onChange={(e) => open(e.target.value)} className="gl-field mb-3 h-11 w-full px-3 text-[16px] font-semibold md:hidden">
        {MENU.map((g) => (
          <optgroup key={g.title} label={g.title}>
            {g.items.map((s) => <option key={s.id} value={s.id}>{s.label}{todo[s.id] ? ` (${todo[s.id]})` : ""}</option>)}
          </optgroup>
        ))}
      </select>

      <div><View act={act} tick={tick} /></div>

      {msg && (
        <div role={msg.ok ? "status" : "alert"} className={`fixed bottom-[76px] left-4 right-4 z-40 flex items-start gap-3 rounded-[2px] px-4 py-3 shadow-[0_8px_24px_rgba(0,0,0,.5)] md:bottom-6 md:left-auto md:right-6 md:max-w-[420px] ${msg.ok ? "bg-gold-note text-gold-ink" : "bg-[#FFD9DD] text-[#5A0A16]"}`}>
          <p className="min-w-0 flex-1 break-words font-medium">{msg.text}</p>
          <button type="button" onClick={() => setMsg(null)} className="font-semibold underline">Close</button>
        </div>
      )}
    </AppShell>
  );
}
