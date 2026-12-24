"use client";

import React, { useEffect, useState } from "react";
import { api } from "@/lib/client";
import PayoutBadge from "@/components/PayoutBadge";
import { LOGOS } from "@/lib/payoutLogos";
import { Empty, HAIR, Head, Loading, Switch, box, btn, btn2, danger, input, label, list, num, type Act, type SectionProps } from "./ui";

type Method = { id: number; name: string; description: string; field_label: string; min_points: number; enabled: boolean; logo: string; kind: "payout" | "credits"; points_per_credit: number };
type Draft = Omit<Method, "id" | "enabled">;
const BLANK: Draft = { name: "", description: "", field_label: "", min_points: 1000, logo: "", kind: "payout", points_per_credit: 1000 };

export default function PayoutOptions({ act, tick }: SectionProps) {
  const [rows, setRows] = useState<Method[] | null>(null);
  const [open, setOpen] = useState<number | "new" | null>(null);
  useEffect(() => { api<{ methods: Method[] }>("/api/admin/payout-methods").then((d) => setRows(d.methods)).catch(() => {}); }, [tick]);

  return (
    <>
      <Head title="Payout options" action={open !== "new" && <button type="button" className={btn} onClick={() => setOpen("new")}>Add option</button>}>
        The ways members can cash out, each with its own minimum.
      </Head>
      {open === "new" && (
        <div className={`${box} mb-3 p-4`}>
          <Form start={BLANK} act={act} submit="Add option" onCancel={() => setOpen(null)} onSave={async (f) => { await api("/api/admin/payout-methods", { body: f }); setOpen(null); return "Cash-out option added."; }} />
        </div>
      )}
      {!rows ? <Loading /> : !rows.length ? <Empty>No options yet. Members see &quot;Cash-out options are coming soon&quot;.</Empty> : (
        <ul className={list}>
          {rows.map((m) => (
            <li key={m.id}>
              <div className="flex flex-wrap items-center gap-x-5 gap-y-2 px-4 py-3">
                <PayoutBadge name={m.name} logo={m.logo} className="!h-9 !w-[116px] !justify-start !border-0 !bg-transparent !px-0 [&_img]:!max-h-[30px]" />
                <div className="min-w-[180px] flex-1 max-sm:order-last max-sm:w-full max-sm:flex-none">
                  <p className="font-semibold">{m.name}</p>
                  <p className="text-[13px] text-gray-500">
                    From {num(m.min_points)} points{m.kind === "credits" ? `, 1 credit = ${num(m.points_per_credit)} points` : `, asks for ${m.field_label}`}
                  </p>
                </div>
                <div className="flex items-center gap-3 max-sm:ml-auto">
                  <Switch name={m.name} on={m.enabled} onChange={(enabled) => act(async () => { await api(`/api/admin/payout-methods/${m.id}`, { method: "PATCH", body: { enabled } }); })} />
                  <button type="button" className={btn2} aria-expanded={open === m.id} onClick={() => setOpen(open === m.id ? null : m.id)}>{open === m.id ? "Close" : "Edit"}</button>
                </div>
              </div>
              {open === m.id && (
                <div className={`border-t ${HAIR} bg-deep px-4 py-4`}>
                  <Form
                    start={m} act={act} submit="Save" saved
                    onSave={async ({ name, description, field_label, min_points, logo, points_per_credit }) => {
                      await api(`/api/admin/payout-methods/${m.id}`, { method: "PATCH", body: { name, description, field_label, min_points, logo, ...(m.kind === "credits" && { points_per_credit }) } });
                      setOpen(null);
                      return "Saved.";
                    }}
                    onDelete={() => confirm(`Delete ${m.name}?`) && act(async () => { await api(`/api/admin/payout-methods/${m.id}`, { method: "DELETE" }); return "Deleted."; })}
                  />
                </div>
              )}
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

function Form({ start, act, submit, saved, onSave, onCancel, onDelete }: {
  start: Draft; act: Act; submit: string; saved?: boolean; onSave: (f: Draft) => Promise<string>; onCancel?: () => void; onDelete?: () => void;
}) {
  const [f, setF] = useState<Draft>(start);
  const [link, setLink] = useState(start.logo.startsWith("https://"));
  const put = (x: Partial<Draft>) => setF((o) => ({ ...o, ...x }));
  const credits = f.kind === "credits";
  return (
    <form onSubmit={(e) => { e.preventDefault(); act(() => onSave(f)); }}>
      <div className="grid gap-3 sm:grid-cols-2">
        {!saved && (
          <label className={label}>
            Type
            <select className={`${input} mt-1`} value={f.kind} onChange={(e) => put(e.target.value === "credits"
              ? { kind: "credits", name: f.name || "FlyDollar Credits", logo: "flycredits", min_points: f.points_per_credit }
              : { kind: "payout", logo: f.logo === "flycredits" ? "" : f.logo })}>
              <option value="payout">Payout (PayPal, crypto, gift card)</option>
              <option value="credits">FlyDollar Credits (for the game)</option>
            </select>
          </label>
        )}
        <label className={label}>Name<input className={`${input} mt-1`} placeholder="e.g. PayPal" value={f.name} onChange={(e) => put({ name: e.target.value })} /></label>
        {credits ? (
          <label className={label}>Points for 1 credit<input className={`${input} mt-1`} type="number" min={1} value={f.points_per_credit} onChange={(e) => put({ points_per_credit: Number(e.target.value), ...(!saved && { min_points: Number(e.target.value) }) })} /></label>
        ) : (
          <label className={label}>What members enter<input className={`${input} mt-1`} placeholder="e.g. PayPal email" value={f.field_label} onChange={(e) => put({ field_label: e.target.value })} /></label>
        )}
        <label className={label}>Minimum points<input className={`${input} mt-1`} type="number" min={1} value={f.min_points} onChange={(e) => put({ min_points: Number(e.target.value) })} /></label>
        <label className={label}>Short description (optional)<input className={`${input} mt-1`} value={f.description} onChange={(e) => put({ description: e.target.value })} /></label>
        <label className={label}>
          Logo
          <select className={`${input} mt-1`} value={link ? "__url" : f.logo} onChange={(e) => { const url = e.target.value === "__url"; setLink(url); put({ logo: url ? "" : e.target.value }); }}>
            <option value="">Automatic, from the name</option>
            {LOGOS.map((l) => <option key={l.key} value={l.key}>{l.label === "ethereum" ? "Ethereum" : l.label}</option>)}
            <option value="__url">Image link</option>
          </select>
        </label>
        {link && <label className={label}>Image link<input className={`${input} mt-1`} type="url" placeholder="https://" value={f.logo} onChange={(e) => put({ logo: e.target.value.trim() })} /></label>}
      </div>
      <div className="mt-4 flex flex-wrap items-center gap-2">
        <button className={btn} disabled={!f.name.trim()}>{submit}</button>
        {onCancel && <button type="button" className={btn2} onClick={onCancel}>Cancel</button>}
        {onDelete && <button type="button" className={`${danger} ml-auto`} onClick={onDelete}>Delete option</button>}
      </div>
    </form>
  );
}
