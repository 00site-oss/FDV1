"use client";

import React, { useEffect, useState } from "react";
import { api } from "@/lib/client";
import { Figure, Head, Loading, TableBox, box, btn, input, num, type SectionProps } from "./ui";

type Prize = { symbol: string; points: number; weight: number };
type Settings = { win_pct: number; prizes: Prize[] };
type Data = { settings: Settings; stats: { plays: number; wins: number; points_paid: number; credits_given: number } };
const SYMBOL_NAMES: Record<string, string> = { fly: "FlyDollar @ (jackpot)", gem: "Diamond", gold: "Gold coin", cash: "Cash" };

export default function GameAdmin({ act, tick }: SectionProps) {
  const [d, setD] = useState<Data | null>(null);
  const [f, setF] = useState<Settings | null>(null);
  useEffect(() => { api<Data>("/api/admin/game").then((x) => { setD(x); setF(x.settings); }).catch(() => {}); }, [tick]);
  if (!d || !f) return <><Head title="Game" /><Loading /></>;

  const { plays, wins, points_paid, credits_given } = d.stats;
  const total = f.prizes.reduce((t, p) => t + (p.points > 0 ? p.weight : 0), 0);
  const avg = total ? f.prizes.reduce((t, p) => t + (p.points > 0 ? (p.weight / total) * p.points : 0), 0) * (f.win_pct / 100) : 0;
  const setPrize = (i: number, k: "points" | "weight", v: number) => setF({ ...f, prizes: f.prizes.map((p, j) => (j === i ? { ...p, [k]: v } : p)) });
  const cell = `${input} !w-[68px] !px-2 !py-1.5 sm:!w-24`;

  return (
    <>
      <Head title="Game" action={<button type="button" className={btn} onClick={() => act(async () => { await api("/api/admin/game", { method: "PUT", body: f }); return "Game settings saved."; })}>Save</button>}>
        A game costs 1 FlyDollar Credit: flip 3 of 27 squares, win if all 3 match. The game stays hidden from members without credits.
      </Head>
      <dl className={`${box} mb-3 grid grid-cols-2 gap-x-4 gap-y-3 px-4 py-3 sm:grid-cols-4`}>
        <Figure k="Games played">{num(plays)}</Figure>
        <Figure k="Wins">{num(wins)}{plays ? ` (${Math.round((wins / plays) * 100)}%)` : ""}</Figure>
        <Figure k="Points won">{num(points_paid)}</Figure>
        <Figure k="Credits given">{num(credits_given)}</Figure>
      </dl>
      <label className={`${box} mb-3 flex items-center justify-between gap-4 px-4 py-3`}>
        <span>Win chance per game (%)</span>
        <input className={cell} type="number" min={0} max={100} value={f.win_pct} onChange={(e) => setF({ ...f, win_pct: Number(e.target.value) })} />
      </label>
      <TableBox>
        <thead><tr><th>Three of a kind</th><th>Prize <span className="max-sm:hidden">(points)</span></th><th>How often <span className="max-sm:hidden">(weight)</span></th><th className="!text-right">Share<span className="max-sm:hidden"> of wins</span></th></tr></thead>
        <tbody>
          {f.prizes.map((p, i) => {
            const name = SYMBOL_NAMES[p.symbol] ?? p.symbol;
            return (
              <tr key={p.symbol}>
                <td className="font-semibold">{name}</td>
                <td><input aria-label={`${name}: prize`} className={cell} type="number" min={0} value={p.points} onChange={(e) => setPrize(i, "points", Number(e.target.value))} /></td>
                <td><input aria-label={`${name}: weight`} className={cell} type="number" min={0} value={p.weight} onChange={(e) => setPrize(i, "weight", Number(e.target.value))} /></td>
                <td className="text-right">{total && p.points > 0 ? `${Math.round((p.weight / total) * 100)}%` : "–"}</td>
              </tr>
            );
          })}
        </tbody>
      </TableBox>
      <p className="mt-3 text-[13px] text-gray-600">On average each credit pays out about {num(Math.round(avg))} points (${(avg / 1000).toFixed(3)}). Set a prize to 0 to turn it off.</p>
    </>
  );
}
