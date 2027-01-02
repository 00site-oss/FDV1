"use client";

import React, { useEffect, useState } from "react";
import { api } from "@/lib/client";
import { RANKS, RANK_TOP, type Perks, type Rank } from "@/lib/rank";
import { Empty, Figure, HAIR, Head, Loading, Status, box, btn, input, label, list, type SectionProps } from "./ui";

type Member = { id: number; email: string; name: string | null; banned: boolean; rank: Rank };

/** What each rank gets, and every member's rank and rates. */
export default function Ranks({ act, tick }: SectionProps) {
  const [f, setF] = useState<Perks | null>(null);
  const [saved, setSaved] = useState("");
  const [members, setMembers] = useState<Member[]>([]);

  const load = async (fresh: boolean) => {
    const d = await api<{ perks: Perks; members: Member[] }>("/api/admin/ranks");
    setMembers(d.members);
    if (fresh) { setF(d.perks); setSaved(JSON.stringify(d.perks)); }
  };
  useEffect(() => { load(true).catch(() => {}); }, []);
  useEffect(() => { if (tick) load(false).catch(() => {}); }, [tick]); // keeps unsaved edits

  if (!f) return <><Head title="Ranks" /><Loading /></>;
  const dirty = JSON.stringify(f) !== saved;
  const save = () => act(async () => { await api("/api/admin/ranks", { method: "PUT", body: f }); await load(true); return "Ranks saved."; });
  const cell = (k: "bonus" | "sunday" | "tokens" | "days", i: number, what: string, max: number) => (
    <label className={label}>
      {what}
      <input aria-label={`${RANKS[i].name}: ${what}`} className={`${input} mt-1`} type="number" min={0} max={max} value={f[k][i]} onChange={(e) => setF({ ...f, [k]: f[k].map((v, j) => (j === i ? Number(e.target.value) : v)) })} />
    </label>
  );

  const number = (k: "wait" | "wait_big" | "big", what: string, min: number, max: number) => (
    <label className={label}>{what}<input className={`${input} mt-1`} type="number" min={min} max={max} value={f[k]} onChange={(e) => setF({ ...f, [k]: Number(e.target.value) })} /></label>
  );

  return (
    <>
      <Head title="Ranks" action={<div className="flex items-center gap-3">{dirty && <Status tone="wait">Not saved yet</Status>}<button type="button" className={btn} disabled={!dirty} onClick={save}>Save</button></div>}>
        Benefits for Silver, Gold and Platinum members. Extra points come from your own share: 50% is 1.5x, 200% is 3x what the partner credits. Tokens and missed days are given once; the highest rank a member reached counts.
      </Head>

      <div className={`${box} mb-6 divide-y divide-line`}>
        {RANKS.map((r, i) => (
          <div key={r.name} className="grid items-end gap-3 px-4 py-3 sm:grid-cols-[130px_1fr_1fr_1fr_1fr]">
            <p className="self-center font-semibold">{r.name}<span className="block text-[13px] font-normal text-gray-500">From {r.at} points</span></p>
            {cell("bonus", i, "Extra points (%)", 500)}
            {cell("sunday", i, "Sunday points", 10000)}
            {cell("tokens", i, "Chargeback tokens", 20)}
            {cell("days", i, "Missed days", 100)}
          </div>
        ))}
        <div className="grid items-end gap-3 px-4 py-3 sm:grid-cols-[130px_1fr_1fr_1fr]">
          <p className="self-center font-semibold">No rank<span className="block text-[13px] font-normal text-gray-500">Points arrive later</span></p>
          {number("wait", "Wait for points (hours, 0 = none)", 0, 720)}
          {number("wait_big", "Wait for big offers (hours)", 0, 720)}
          {number("big", "Big offers: over this many points", 1, 1000000)}
        </div>
        <div className="grid gap-3 px-4 py-3 sm:grid-cols-2">
          <label className={label}>
            Who can redeem bonus codes
            <select className={`${input} mt-1`} value={f.codes_from} onChange={(e) => setF({ ...f, codes_from: Number(e.target.value) })}>
              <option value={0}>Everyone</option><option value={1}>Silver and higher</option><option value={2}>Gold and higher</option><option value={3}>Platinum only</option>
            </select>
          </label>
          <label className={label}>
            Who sees new bonus codes early
            <select className={`${input} mt-1`} value={f.preview_from} onChange={(e) => setF({ ...f, preview_from: Number(e.target.value) })}>
              <option value={4}>Nobody</option><option value={1}>Silver and higher</option><option value={2}>Gold and higher</option><option value={3}>Platinum only</option>
            </select>
          </label>
        </div>
      </div>

      <h2 className="mb-2 text-[16px]">Members ({members.length})</h2>
      {!members.length ? <Empty>No members yet.</Empty> : (
        <ul className={list}>
          {members.map((m) => (
            <li key={m.id} className="flex flex-wrap items-center gap-x-5 gap-y-2 px-4 py-3">
              <div className="min-w-[180px] flex-1">
                <p className="flex flex-wrap items-center gap-x-3"><b className="font-semibold">{m.name || "No name"}</b><span className="text-[13px] font-semibold" style={{ color: RANKS[m.rank.tier - 1]?.color ?? "#8B9AC0" }}>{RANKS[m.rank.tier - 1]?.name ?? "No rank"}</span>{m.banned && <Status tone="bad">Suspended</Status>}</p>
                <p className="break-all text-[13px] text-gray-500">{m.email}, #{m.id}</p>
              </div>
              <dl className={`grid w-full grid-cols-3 gap-x-4 gap-y-2 border-t ${HAIR} pt-2 sm:w-[430px] sm:grid-cols-5 sm:border-0 sm:pt-0`}>
                <Figure k="Total">{m.rank.score} / {RANK_TOP}</Figure>
                <Figure k="Credited">{m.rank.credited.rate}%</Figure>
                <Figure k="Completion">{m.rank.completion.rate}%</Figure>
                <Figure k="Quality">{m.rank.quality.rate}%</Figure>
                <Figure k="Missing">{m.rank.missing.rate}%<span className="block whitespace-nowrap text-[12px] font-normal text-gray-500" title="Days with a credited offer, of all days since they joined">{m.rank.missing.active} of {m.rank.missing.days} days</span></Figure>
              </dl>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
