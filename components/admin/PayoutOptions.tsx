"use client";

import React, { useEffect, useState } from "react";
import { api } from "@/lib/client";
import PayoutBadge from "@/components/PayoutBadge";
import Flag, { Flags, countryName } from "@/components/Flag";
import { COUNTRY_CODES } from "@/lib/countryCodes";
import { CURRENCIES, moneyShort } from "@/lib/money";
import { LOGOS } from "@/lib/payoutLogos";
import GiftCodes from "./GiftCodes";
import { Empty, HAIR, Head, Loading, Status, Switch, box, btn, btn2, danger, input, label, list, num, type Act, type SectionProps } from "./ui";

type Method = { id: number; name: string; description: string; field_label: string; min_points: number; enabled: boolean; logo: string; kind: "payout" | "credits" | "giftcard"; points_per_credit: number; currency: string; countries: string[]; free_codes: number };
type Draft = Omit<Method, "id" | "enabled" | "free_codes">;
const BLANK: Draft = { name: "", description: "", field_label: "", min_points: 1000, logo: "", kind: "payout", points_per_credit: 1000, currency: "USD", countries: [] };

export default function PayoutOptions({ act, tick }: SectionProps) {
  const [rows, setRows] = useState<Method[] | null>(null);
  const [open, setOpen] = useState<number | "new" | null>(null);
  const [codes, setCodes] = useState<number | null>(null); // gift card whose claim codes are open
  useEffect(() => { api<{ methods: Method[] }>("/api/admin/payout-methods").then((d) => setRows(d.methods)).catch(() => {}); }, [tick]);

  return (
    <>
      <Head title="Payout options" action={open !== "new" && <button type="button" className={btn} onClick={() => setOpen("new")}>Add option</button>}>
        The ways members can cash out. Instant gift cards hand out the claim codes you add here.
      </Head>
      {open === "new" && (
        <div className={`${box} mb-3 p-4`}>
          <Form start={BLANK} act={act} submit="Add option" onCancel={() => setOpen(null)} onSave={async (f) => { await api("/api/admin/payout-methods", { body: f }); setOpen(null); return f.kind === "giftcard" ? "Gift card added. Now add its claim codes." : "Cash-out option added."; }} />
        </div>
      )}
      {!rows ? <Loading /> : !rows.length ? <Empty>No options yet. Members see that there is nothing to cash out yet.</Empty> : (
        <ul className={list}>
          {rows.map((m) => (
            <li key={m.id}>
              <div className="flex flex-wrap items-center gap-x-5 gap-y-2 px-4 py-3">
                <PayoutBadge name={m.name} logo={m.logo} className="!h-9 !w-[116px] !justify-start !border-0 !bg-transparent !px-0 [&_img]:!max-h-[30px]" />
                <div className="min-w-[180px] flex-1">
                  <p className="flex flex-wrap items-center gap-2 font-semibold">{m.name}<Flags codes={m.countries} max={8} /></p>
                  <p className="text-[13px] text-gray-500">
                    {m.kind === "giftcard" ? `Instant gift card, ${moneyShort(100, m.currency)} = ${num(m.points_per_credit)} points` : `From ${num(m.min_points)} points`}{m.kind === "giftcard" ? "" : m.kind === "credits" ? `, 1 credit = ${num(m.points_per_credit)} points` : `, asks for ${m.field_label}`}
                  </p>
                  {m.kind === "giftcard" && <Status tone={m.free_codes ? "good" : "wait"}>{m.free_codes ? `${num(m.free_codes)} code${m.free_codes === 1 ? "" : "s"} left` : "Out of stock"}</Status>}
                </div>
                <div className="flex items-center gap-3">
                  {m.kind === "giftcard" && <button type="button" className={btn2} aria-expanded={codes === m.id} onClick={() => setCodes(codes === m.id ? null : m.id)}>{codes === m.id ? "Hide codes" : "Claim codes"}</button>}
                  <Switch name={m.name} on={m.enabled} onChange={(enabled) => act(async () => { await api(`/api/admin/payout-methods/${m.id}`, { method: "PATCH", body: { enabled } }); })} />
                  <button type="button" className={btn2} aria-expanded={open === m.id} onClick={() => setOpen(open === m.id ? null : m.id)}>{open === m.id ? "Close" : "Edit"}</button>
                </div>
              </div>
              {codes === m.id && <div className={`border-t ${HAIR} bg-deep px-4 py-4`}><GiftCodes id={m.id} currency={m.currency} rate={m.points_per_credit} act={act} tick={tick} /></div>}
              {open === m.id && (
                <div className={`border-t ${HAIR} bg-deep px-4 py-4`}>
                  <Form
                    start={m} act={act} submit="Save" saved
                    onSave={async ({ name, description, field_label, min_points, logo, points_per_credit, kind, currency, countries }) => {
                      await api(`/api/admin/payout-methods/${m.id}`, { method: "PATCH", body: { name, description, field_label, min_points, logo, countries, ...(kind !== "payout" && { points_per_credit }), ...(kind !== "credits" && { kind, currency }) } });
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
  const credits = f.kind === "credits", gift = f.kind === "giftcard";
  const one = moneyShort(100, f.currency);
  return (
    <form onSubmit={(e) => { e.preventDefault(); act(() => onSave(f)); }}>
      <div className="grid gap-3 sm:grid-cols-2">
        {!(saved && credits) && (
          <label className={label}>
            Type
            <select className={`${input} mt-1`} value={f.kind} onChange={(e) => put(e.target.value === "credits"
              ? { kind: "credits", name: f.name || "FlyDollar Credits", logo: "flycredits", min_points: f.points_per_credit }
              : { kind: e.target.value as Draft["kind"], logo: f.logo === "flycredits" ? "" : f.logo })}>
              <option value="payout">Payout you send by hand (PayPal, crypto)</option>
              <option value="giftcard">Instant gift card (claim codes)</option>
              {!saved && <option value="credits">FlyDollar Credits (for the game)</option>}
            </select>
          </label>
        )}
        <label className={label}>Name<input className={`${input} mt-1`} placeholder={gift ? "e.g. Amazon GBP" : "e.g. PayPal"} value={f.name} onChange={(e) => put({ name: e.target.value })} /></label>
        {gift ? (
          <>
            <label className={label}>Currency on the cards<select className={`${input} mt-1`} value={f.currency} onChange={(e) => put({ currency: e.target.value })}>{CURRENCIES.map((c) => <option key={c}>{c}</option>)}</select></label>
            <label className={label}>
              Price in points for {one}
              <input className={`${input} mt-1`} type="number" min={1} max={100000} value={f.points_per_credit} onChange={(e) => put({ points_per_credit: Number(e.target.value) })} />
              <span className="mt-1 block text-gray-500">{one} costs members ${(f.points_per_credit / 1000).toFixed(2)} in points. A {moneyShort(1000, f.currency)} card is {num(f.points_per_credit * 10)} points.</span>
            </label>
          </>
        ) : credits ? (
          <label className={label}>Points for 1 credit<input className={`${input} mt-1`} type="number" min={1} value={f.points_per_credit} onChange={(e) => put({ points_per_credit: Number(e.target.value), ...(!saved && { min_points: Number(e.target.value) }) })} /></label>
        ) : (
          <label className={label}>What members enter<input className={`${input} mt-1`} placeholder="e.g. PayPal email" value={f.field_label} onChange={(e) => put({ field_label: e.target.value })} /></label>
        )}
        {!gift && <label className={label}>Minimum points<input className={`${input} mt-1`} type="number" min={1} value={f.min_points} onChange={(e) => put({ min_points: Number(e.target.value) })} /></label>}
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
        {!credits && <Countries value={f.countries} onChange={(countries) => put({ countries })} />}
      </div>
      <div className="mt-4 flex flex-wrap items-center gap-2">
        <button className={btn} disabled={!f.name.trim()}>{submit}</button>
        {onCancel && <button type="button" className={btn2} onClick={onCancel}>Cancel</button>}
        {onDelete && <button type="button" className={`${danger} ml-auto`} onClick={onDelete}>Delete option</button>}
      </div>
    </form>
  );
}

/** Where the reward works. Everybody else doesn't see it. */
function Countries({ value, onChange }: { value: string[]; onChange: (v: string[]) => void }) {
  const rest = COUNTRY_CODES.filter((c) => c !== "xx" && !value.includes(c)).map((c) => [c, countryName(c)]).sort((a, b) => a[1].localeCompare(b[1]));
  return (
    <div className="sm:col-span-2">
      <label className={label}>
        Countries where it works
        <select className={`${input} mt-1`} value="" onChange={(e) => e.target.value && onChange([...value, e.target.value])}>
          <option value="">{value.length ? "Add another country" : "All countries. Pick one to hide it from the rest"}</option>
          {rest.map(([c, n]) => <option key={c} value={c}>{n}</option>)}
        </select>
      </label>
      {value.length > 0 && <p className="mt-1 text-[13px] text-gray-500">Only members from {value.length === 1 ? "this country" : "these countries"} can see and redeem it.</p>}
      {value.length > 0 && (
        <ul className="mt-2 flex flex-wrap gap-2">
          {value.map((c) => (
            <li key={c}>
              <button type="button" aria-label={`Remove ${countryName(c)}`} onClick={() => onChange(value.filter((x) => x !== c))} className={`${btn2} inline-flex items-center gap-2`}>
                <Flag code={c} />{countryName(c)}<span aria-hidden className="text-gray-500">&times;</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
