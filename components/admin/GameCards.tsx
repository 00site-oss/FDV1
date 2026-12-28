"use client";

import React, { useEffect, useState } from "react";
import { api } from "@/lib/client";
import { Empty, Figure, HAIR, Head, Loading, Status, Switch, box, btn, btn2, danger, input, label, list, num, usd, type SectionProps } from "./ui";

type Settings = { enabled: boolean; activation: number[]; renewal: number };
type Card = { id: number; email: string; name: string | null; banned: boolean; last4: string | null; state: "inactive" | "active" | "stopped"; blocked: boolean; valid_until: string | null; balance: number };
const RANK = ["No rank", "Silver", "Gold", "Platinum"];
const day = (d: string) => new Date(d).toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "America/Los_Angeles" });

/** Virtual Game Cards: what they cost, and every member's card. */
export default function GameCards({ act, tick }: SectionProps) {
  const [f, setF] = useState<Settings | null>(null);
  const [saved, setSaved] = useState("");
  const [cards, setCards] = useState<Card[]>([]);
  const [fees, setFees] = useState(0);
  const [find, setFind] = useState("");

  const load = async (fresh: boolean) => {
    const d = await api<{ settings: Settings; fees: number; cards: Card[] }>("/api/admin/cards");
    setCards(d.cards); setFees(d.fees);
    if (fresh) { setF(d.settings); setSaved(JSON.stringify(d.settings)); }
  };
  useEffect(() => { load(true).catch(() => {}); }, []);
  useEffect(() => { if (tick) load(false).catch(() => {}); }, [tick]); // keeps unsaved edits

  if (!f) return <><Head title="Game cards" /><Loading /></>;
  const dirty = JSON.stringify(f) !== saved;
  const save = () => act(async () => { await api("/api/admin/cards", { method: "PUT", body: f }); await load(true); return "Game cards saved."; });
  const does = (c: Card, action: string, done: string, ask?: string) => () => {
    if (!ask || confirm(ask)) act(async () => { await api("/api/admin/cards", { body: { userId: String(c.id), action } }); return done; });
  };
  const count = (s: Card["state"]) => cards.filter((c) => c.state === s).length;
  const shown = cards.filter((c) => `${c.name ?? ""} ${c.email} ${c.id} ${c.last4 ?? ""}`.toLowerCase().includes(find.trim().toLowerCase()));

  return (
    <>
      <Head title="Game cards" action={<div className="flex items-center gap-3">{dirty && <Status tone="wait">Not saved yet</Status>}<button type="button" className={btn} disabled={!dirty} onClick={save}>Save</button></div>}>
        Members need their Virtual Game Card to cash out. They activate it themselves, and it renews every Friday (US Pacific time).
      </Head>

      <div className={`${box} divide-y divide-line`}>
        <div className="flex items-center justify-between gap-4 px-4 py-3">
          <div><p className="font-semibold">Cash-outs need a game card</p><p className="text-[13px] text-gray-600">Off: members cash out without a card and no fees are taken.</p></div>
          <Switch on={f.enabled} name="Cash-outs need a game card" onChange={(v) => setF({ ...f, enabled: v })} />
        </div>
        <div className="grid grid-cols-2 gap-3 px-4 py-3 sm:grid-cols-5">
          {RANK.map((r, i) => (
            <label key={r} className={label}>{r}: activation
              <input className={`${input} mt-1`} type="number" min={0} value={f.activation[i]} onChange={(e) => setF({ ...f, activation: f.activation.map((v, j) => (j === i ? Number(e.target.value) : v)) })} />
            </label>
          ))}
          <label className={label}>Friday renewal<input className={`${input} mt-1`} type="number" min={0} value={f.renewal} onChange={(e) => setF({ ...f, renewal: Number(e.target.value) })} /></label>
        </div>
        <p className="px-4 py-3 text-[13px] text-gray-600">All in points, 0 is free. Without enough points a renewal takes the balance below zero once, and the card stops until the member has earned it back.</p>
      </div>

      <dl className={`${box} my-4 grid grid-cols-2 gap-3 px-4 py-3 sm:grid-cols-4`}>
        <Figure k="Active">{count("active")}</Figure><Figure k="Stopped, below zero">{count("stopped")}</Figure><Figure k="Not activated">{count("inactive")}</Figure><Figure k="Fees taken">{num(fees)} points ({usd(fees / 10)})</Figure>
      </dl>

      <div className="mb-2 flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-[16px]">Members ({cards.length})</h2>
        <input aria-label="Search cards" placeholder="Search name, email or last 4" value={find} onChange={(e) => setFind(e.target.value)} className={`${input} sm:!w-[240px]`} />
      </div>
      {!shown.length ? <Empty>No cards found.</Empty> : (
        <ul className={list}>
          {shown.map((c) => (
            <li key={c.id} className="flex flex-wrap items-center gap-x-5 gap-y-2 px-4 py-3">
              <div className="min-w-[180px] flex-1">
                <b className="font-semibold">{c.name || "No name"}</b>
                <p className="break-all text-[13px] text-gray-500">{c.email}, #{c.id}</p>
              </div>
              <dl className={`grid w-full grid-cols-3 gap-x-4 border-t ${HAIR} pt-2 sm:w-[300px] sm:border-0 sm:pt-0`}>
                <Figure k="Card">{c.last4 ? `•••• ${c.last4}` : "–"}</Figure>
                <Figure k="Balance">{num(c.balance)}</Figure>
                <Figure k="Status"><Status tone={c.blocked || c.state === "stopped" ? "bad" : c.state === "active" ? "good" : "off"}>{c.blocked ? "Blocked" : c.state === "active" ? `To ${day(c.valid_until!)}` : c.state === "stopped" ? "Stopped" : "Not active"}</Status></Figure>
              </dl>
              <div className="flex flex-wrap gap-1.5 md:w-[250px] md:justify-end">
                {c.state === "inactive" && !c.blocked && <button type="button" className={btn2} onClick={does(c, "activate", "Card activated without a fee.")}>Activate free</button>}
                {c.last4 && <button type="button" className={btn2} onClick={does(c, "new", "New number and PIN made.", `Give ${c.name || c.email} a new card number and PIN? The old ones stop working.`)}>New number</button>}
                {c.blocked ? <button type="button" className={btn2} onClick={does(c, "unblock", "Card unblocked.")}>Unblock</button> : <button type="button" className={danger} onClick={does(c, "block", "Card blocked.", `Block the card of ${c.name || c.email}? They can't cash out until you unblock it.`)}>Block</button>}
              </div>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
