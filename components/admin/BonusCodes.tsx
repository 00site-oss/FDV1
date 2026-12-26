"use client";

import React, { useEffect, useState } from "react";
import { api } from "@/lib/client";
import { Empty, Figure, Head, Loading, Status, Switch, box, btn, btn2, danger, input, label, list, num, when, type SectionProps } from "./ui";

type BCode = { id: number; code: string; points: number; reward: "points" | "credits"; max_uses: number; expires_at: string | null; enabled: boolean; preview: boolean; user_id: number | null; created_at: string; uses: number; points_given: number };
const BLANK = { code: "", points: 100, max_uses: 0, expires_at: "", reward: "points" as BCode["reward"], preview: true };

const status = (c: BCode): ["good" | "bad" | "wait" | "off", string] =>
  !c.enabled ? ["off", "Off"]
  : c.expires_at && new Date(c.expires_at) <= new Date() ? ["bad", "Expired"]
  : c.max_uses > 0 && c.uses >= c.max_uses ? ["wait", "Used up"]
  : ["good", "Live"];

export default function BonusCodes({ act, tick }: SectionProps) {
  const [rows, setRows] = useState<BCode[] | null>(null);
  const [adding, setAdding] = useState(false);
  const [f, setF] = useState(BLANK);
  useEffect(() => { api<{ codes: BCode[] }>("/api/admin/bonus-codes").then((d) => setRows(d.codes)).catch(() => {}); }, [tick]);
  const random = () => {
    const abc = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
    const a = new Uint32Array(8);
    crypto.getRandomValues(a);
    setF((x) => ({ ...x, code: "FLY" + Array.from(a, (n) => abc[n % abc.length]).join("") }));
  };
  const create = async (e: React.FormEvent) => {
    e.preventDefault();
    const ok = await act(async () => {
      await api("/api/admin/bonus-codes", { body: { ...f, expires_at: f.expires_at ? new Date(f.expires_at).toISOString() : "" } });
      return "Code created.";
    });
    if (ok) { setF(BLANK); setAdding(false); }
  };

  return (
    <>
      <Head title="Bonus codes" action={!adding && <button type="button" className={btn} onClick={() => setAdding(true)}>Create code</button>}>
        Members redeem these on the Earn page, once each. Which ranks can use them is set under Ranks. Bonus points can be cashed out but don&apos;t count toward unlocking chat.
      </Head>
      {adding && (
        <form onSubmit={create} className={`${box} mb-3 p-4`}>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className={label}>
              Code
              <span className="mt-1 flex gap-2">
                <input autoFocus className={`${input} uppercase`} placeholder="e.g. WELCOME500" maxLength={32} value={f.code} onChange={(e) => setF({ ...f, code: e.target.value.toUpperCase() })} />
                <button type="button" className={btn2} onClick={random}>Random</button>
              </span>
            </label>
            <div className="grid grid-cols-2 gap-3">
              <label className={label}>
                Gives
                <select className={`${input} mt-1`} value={f.reward} onChange={(e) => setF({ ...f, reward: e.target.value as BCode["reward"], points: e.target.value === "credits" ? 1 : 100 })}>
                  <option value="points">Points</option>
                  <option value="credits">FlyDollar Credits (game)</option>
                </select>
              </label>
              <label className={label}>{f.reward === "credits" ? "Credits" : "Points"}<input className={`${input} mt-1`} type="number" min={1} value={f.points} onChange={(e) => setF({ ...f, points: Number(e.target.value) })} /></label>
            </div>
            <label className={label}>Max uses (0 = no limit)<input className={`${input} mt-1`} type="number" min={0} value={f.max_uses} onChange={(e) => setF({ ...f, max_uses: Number(e.target.value) })} /></label>
            <label className={label}>Expires (optional)<input className={`${input} mt-1 [color-scheme:dark]`} type="datetime-local" value={f.expires_at} onChange={(e) => setF({ ...f, expires_at: e.target.value })} /></label>
          </div>
          <label className="mt-3 flex items-center gap-2.5 text-[13px] text-gray-700"><input type="checkbox" checked={f.preview} onChange={(e) => setF({ ...f, preview: e.target.checked })} className="h-4 w-4 accent-[#E8CB85]" /> Show it early to high ranks, before you announce it</label>
          <div className="mt-4 flex gap-2">
            <button className={btn} disabled={!f.code.trim()}>Create code</button>
            <button type="button" className={btn2} onClick={() => setAdding(false)}>Cancel</button>
          </div>
        </form>
      )}
      {!rows ? <Loading /> : !rows.length ? <Empty>No codes yet.</Empty> : (
        <ul className={list}>
          {rows.map((c) => {
            const [tone, text] = status(c);
            const unit = c.reward === "credits" ? "credits" : "points";
            return (
              <li key={c.id} className="flex flex-wrap items-center gap-x-5 gap-y-2 px-4 py-3">
                <div className="min-w-[180px] flex-1">
                  <p className="flex flex-wrap items-center gap-x-3"><b className="break-all font-semibold">{c.code}</b><Status tone={tone}>{text}</Status></p>
                  <p className="text-[13px] text-gray-500">{c.expires_at ? `Expires ${when(c.expires_at)}` : "Never expires"}{!c.user_id && <>, <button type="button" className="text-gold hover:underline" title="Change" onClick={() => act(async () => { await api(`/api/admin/bonus-codes/${c.id}`, { method: "PATCH", body: { preview: !c.preview } }); })}>{c.preview ? "shown early to high ranks" : "not shown early"}</button></>}</p>
                </div>
                <dl className="grid w-full grid-cols-3 gap-x-4 sm:w-[290px]">
                  <Figure k="Gives">{num(c.points)} {unit}</Figure>
                  <Figure k="Used">{num(c.uses)}{c.max_uses > 0 ? ` of ${num(c.max_uses)}` : ""}</Figure>
                  <Figure k="Total given">{num(c.points_given)}</Figure>
                </dl>
                <div className="flex items-center gap-2 sm:w-[176px]">
                  <Switch name={`Code ${c.code}`} on={c.enabled} onChange={(enabled) => act(async () => { await api(`/api/admin/bonus-codes/${c.id}`, { method: "PATCH", body: { enabled } }); })} />
                  <button type="button" className={btn2} onClick={() => navigator.clipboard?.writeText(c.code)}>Copy</button>
                  {c.uses === 0 && <button type="button" className={danger} onClick={() => confirm(`Delete ${c.code}?`) && act(async () => { await api(`/api/admin/bonus-codes/${c.id}`, { method: "DELETE" }); return "Deleted."; })}>Delete</button>}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}
