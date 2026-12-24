"use client";

import React, { useEffect, useState } from "react";
import { api } from "@/lib/client";
import { Empty, Head, Loading, Status, TableBox, Tabs, btn2, list, when, type SectionProps } from "./ui";

type Conv = { id: number; wall: string; txn_id: string; kind: string; points: number; usd: number | null; offer_name: string | null; reversed: boolean; ip: string | null; created_at: string; email: string };
type Log = { id: number; slug: string; ip: string | null; query: string; ok: boolean; result: string; created_at: string; retried_at: string | null };

const tone = (c: Conv) => (c.points < 0 ? "text-[#FF8A96]" : c.reversed ? "text-gray-500 line-through" : "text-mint");

/** Every completed survey or offer. */
export function Conversions({ tick }: SectionProps) {
  const [rows, setRows] = useState<Conv[] | null>(null);
  useEffect(() => { api<{ conversions: Conv[] }>("/api/admin/conversions").then((d) => setRows(d.conversions)).catch(() => {}); }, [tick]);
  return (
    <>
      <Head title="Conversions">Every completed survey and offer. Points taken back by a partner are red.</Head>
      {!rows ? <Loading /> : !rows.length ? <Empty>No conversions yet.</Empty> : (
        <>
          {/* phones: a list instead of a wide table */}
          <ul className={`${list} sm:hidden`}>
            {rows.map((c) => (
              <li key={c.id} className="flex items-start gap-3 px-4 py-2.5">
                <div className="min-w-0 flex-1">
                  <p className="font-semibold">{c.wall}{c.offer_name && <span className="font-normal text-gray-600">, {c.offer_name}</span>}</p>
                  <p className="break-all text-[13px] text-gray-600">{c.email}</p>
                  <p className="break-all text-[13px] text-gray-500">{when(c.created_at)}, {c.txn_id}</p>
                </div>
                <p className="text-right"><b className={tone(c)}>{c.points > 0 ? "+" : ""}{c.points.toLocaleString()}</b><span className="block text-[13px] text-gray-600">{c.usd !== null ? `$${c.usd.toFixed(2)}` : "–"}</span></p>
              </li>
            ))}
          </ul>
          <div className="max-sm:hidden">
        <TableBox>
          <thead><tr><th>When</th><th>Partner</th><th>Member</th><th>Transaction</th><th className="!text-right">Points</th><th className="!text-right">Revenue</th></tr></thead>
          <tbody>
            {rows.map((c) => (
              <tr key={c.id}>
                <td className="whitespace-nowrap text-gray-600">{when(c.created_at)}</td>
                <td className="whitespace-nowrap">{c.wall}</td>
                <td>{c.email}</td>
                <td className="text-[13px] text-gray-600">{c.offer_name && <span className="block text-ink">{c.offer_name}</span>}{c.txn_id}</td>
                <td className={`text-right font-semibold ${tone(c)}`}>{c.points > 0 ? "+" : ""}{c.points.toLocaleString()}</td>
                <td className="text-right">{c.usd !== null ? `$${c.usd.toFixed(2)}` : "–"}</td>
              </tr>
            ))}
          </tbody>
        </TableBox>
          </div>
        </>
      )}
    </>
  );
}

/** Every message a partner sent about earnings, accepted or refused. */
export function Postbacks({ act, tick }: SectionProps) {
  const [rows, setRows] = useState<Log[] | null>(null);
  const [show, setShow] = useState<"all" | "refused">("all");
  useEffect(() => { api<{ log: Log[] }>("/api/admin/postbacks").then((d) => setRows(d.log)).catch(() => {}); }, [tick]);
  const shown = rows?.filter((l) => show === "all" || !l.ok);
  return (
    <>
      <Head title="Postback log" action={<Tabs value={show} onChange={setShow} options={[["all", "All"], ["refused", "Refused"]]} />}>
        What partners sent about members&apos; earnings. After fixing a setting, press Retry on a refused one. Each transaction only counts once.
      </Head>
      {!shown ? <Loading /> : !shown.length ? <Empty>{show === "all" ? "No postbacks received yet." : "None refused."}</Empty> : (
        <ul className={list}>
          {shown.map((l) => (
            <li key={l.id} className="px-4 py-3">
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
                <span className="w-[72px]"><Status tone={l.ok ? "good" : "bad"}>{l.ok ? "Accepted" : "Refused"}</Status></span>
                <b className="font-semibold">{l.slug}</b>
                <span className="min-w-[160px] flex-1 text-gray-700">{l.result}</span>
                <span className="text-[13px] text-gray-500">{when(l.created_at)}</span>
                {!l.ok && (l.retried_at ? <span className="text-[13px] text-gray-500">Retried</span> : (
                  <button type="button" className={btn2} onClick={() => act(async () => { await api(`/api/admin/postbacks/${l.id}/retry`, { body: {} }); return "Retried: accepted."; })}>Retry</button>
                ))}
              </div>
              <details className="mt-1 text-[13px] text-gray-500">
                <summary className="cursor-pointer hover:text-mint">Data received</summary>
                <code className="mt-1 block break-all">{l.query}</code>
                <span className="mt-1 block">From {l.ip || "an unknown IP"}</span>
              </details>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
