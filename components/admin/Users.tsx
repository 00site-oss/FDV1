"use client";

import React, { useEffect, useMemo, useState } from "react";
import { api } from "@/lib/client";
import Flag, { countryName } from "@/components/Flag";
import { COUNTRY_CODES } from "@/lib/countryCodes";
import { Empty, Figure, HAIR, Head, Loading, Status, Switch, btn, btn2, danger, input, label, list, num, usd, type SectionProps } from "./ui";

type AUser = { id: number; email: string; name: string | null; created_at: string; banned: boolean; chat_muted: boolean; country: string; chat_role: string; chat_can_delete: boolean; balance: number; earned: number; offers: number; paid_points: number };

export default function Users({ act, tick }: SectionProps) {
  const [rows, setRows] = useState<AUser[] | null>(null);
  const [q, setQ] = useState("");
  const [open, setOpen] = useState<number | null>(null);
  useEffect(() => { api<{ users: AUser[] }>("/api/admin/users").then((d) => setRows(d.users)).catch(() => {}); }, [tick]);
  const shown = rows?.filter((u) => !q || `${u.email} ${u.name ?? ""} #${u.id}`.toLowerCase().includes(q.toLowerCase()));

  return (
    <>
      <Head title="Users" action={<input type="search" aria-label="Search users" className={`${input} sm:!w-[220px]`} placeholder="Search users" value={q} onChange={(e) => setQ(e.target.value)} />}>
        Balances, chat rights and bans.
      </Head>
      {!shown ? <Loading /> : !shown.length ? <Empty>No users found.</Empty> : (
        <ul className={list}>
          {shown.map((u) => (
            <li key={u.id}>
              <div className="flex flex-wrap items-center gap-x-5 gap-y-2 px-4 py-3">
                <div className="min-w-[200px] flex-1">
                  <p className="flex flex-wrap items-center gap-x-2">
                    <Flag code={u.country} className="h-3 w-[18px]" />
                    <b className="font-semibold">{u.name || "No name"}</b>
                    {u.banned && <Status tone="bad">Banned</Status>}
                    {u.chat_muted && <Status tone="wait">Muted</Status>}
                    {u.chat_role === "mod" && <Status tone="good">Moderator</Status>}
                  </p>
                  <p className="break-all text-[13px] text-gray-500">{u.email}, #{u.id}</p>
                </div>
                <dl className="grid w-full grid-cols-4 gap-x-4 sm:w-[300px]">
                  <Figure k="Balance">{num(u.balance)}</Figure>
                  <Figure k="Earned">{num(u.earned)}</Figure>
                  <Figure k="Offers">{num(u.offers)}</Figure>
                  <Figure k="Paid out">{usd(Math.round(u.paid_points / 10))}</Figure>
                </dl>
                <button type="button" className={`${btn2} sm:w-[76px]`} aria-expanded={open === u.id} onClick={() => setOpen(open === u.id ? null : u.id)}>{open === u.id ? "Close" : "Manage"}</button>
              </div>
              {open === u.id && <Manage u={u} act={act} />}
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

function Manage({ u, act }: { u: AUser; act: SectionProps["act"] }) {
  const [points, setPoints] = useState("");
  const [reason, setReason] = useState("");
  const patch = (body: object, done: string) => act(async () => { await api(`/api/admin/users/${u.id}`, { method: "PATCH", body }); return done; });
  const countries = useMemo(
    () => COUNTRY_CODES.map((c) => ({ c, n: countryName(c) })).filter((x) => x.n.toLowerCase() !== x.c).sort((a, b) => a.n.localeCompare(b.n)),
    []
  );
  const row = "flex items-center justify-between gap-3";
  return (
    <div className={`grid gap-x-8 gap-y-5 border-t ${HAIR} bg-[#19050A] px-4 py-4 lg:grid-cols-2`}>
      <form className="space-y-3" onSubmit={async (e) => { e.preventDefault(); if (await patch({ adjust: Number(points), reason }, "Points adjusted.")) { setPoints(""); setReason(""); } }}>
        <p className="font-semibold">Adjust points</p>
        <div className="grid grid-cols-[110px_minmax(0,1fr)] gap-2">
          <label className={label}>Points<input className={`${input} mt-1`} type="number" step="any" placeholder="-100" value={points} onChange={(e) => setPoints(e.target.value)} /></label>
          <label className={label}>Reason (the member sees it)<input className={`${input} mt-1`} maxLength={150} value={reason} onChange={(e) => setReason(e.target.value)} /></label>
        </div>
        <button className={btn} disabled={!Number(points) || !reason.trim()}>Adjust points</button>
        <p className="text-[13px] text-gray-500">Use a minus sign to take points away.</p>
      </form>
      <div>
        <p className="mb-1 font-semibold">Account</p>
        <div className={row}>
          <span>Country</span>
          <select aria-label="Country" value={u.country} onChange={(e) => patch({ country: e.target.value }, "Country saved.")} className={`${input} !w-[190px] !py-1.5`}>
            <option value="">No country</option>
            {countries.map((x) => <option key={x.c} value={x.c}>{x.n}</option>)}
          </select>
        </div>
        <div className={`${row} mt-1`}><span>Chat moderator</span><Switch name="Chat moderator" on={u.chat_role === "mod"} onChange={(v) => patch({ chat_mod: v }, v ? "Now a moderator." : "No longer a moderator.")} /></div>
        <div className={row}><span>Can delete own messages</span><Switch name="Can delete own messages" on={u.chat_can_delete} onChange={(v) => patch({ chat_can_delete: v }, v ? "Can delete own messages." : "Can't delete own messages.")} /></div>
        <div className={row}><span>Muted in chat</span><Switch name="Muted in chat" on={u.chat_muted} onChange={(v) => patch({ chat_muted: v }, v ? "Muted in chat." : "Unmuted.")} /></div>
        <button type="button" className={`${u.banned ? btn2 : danger} -ml-3 mt-1`} onClick={() => (u.banned || confirm(`Ban ${u.email}? They can't open offerwalls, chat or cash out.`)) && patch({ banned: !u.banned }, u.banned ? "Unbanned." : "Banned.")}>{u.banned ? "Unban member" : "Ban member"}</button>
      </div>
    </div>
  );
}
