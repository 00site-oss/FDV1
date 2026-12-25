"use client";

import React, { useEffect, useState } from "react";
import { api } from "@/lib/client";
import { Figure, HAIR, Head, Loading, Status, Switch, box, btn, btn2, input, label, usd, type SectionProps } from "./ui";

type Settings = { enabled: boolean; method_id: number | null; max_cents: number; day_cents: number; first_waits: boolean };
type Data = { settings: Settings; hasKey: boolean; hasProxy: boolean; balance: number | null; problem: string; options: { id: number; name: string }[]; day: number };

/** Automatic LTC cash-outs through the owner's own Plisio account. */
export default function CryptoPay({ act, tick }: SectionProps) {
  const [d, setD] = useState<Data | null>(null);
  const [f, setF] = useState({ method: "", max: "", day: "" });
  useEffect(() => {
    api<Data>("/api/admin/crypto?balance=1").then((x) => {
      setD(x);
      setF({ method: String(x.settings.method_id ?? ""), max: (x.settings.max_cents / 100).toFixed(2), day: (x.settings.day_cents / 100).toFixed(2) });
    }).catch(() => {});
  }, [tick]);
  if (!d) return <><Head title="Crypto payouts" /><Loading /></>;
  const s = d.settings;
  const put = (body: object, done: string) => act(async () => { await api("/api/admin/crypto", { method: "PUT", body }); return done; });
  const dollars = (v: string) => Math.round(Number(v) * 100);

  return (
    <>
      <Head title="Crypto payouts">Sends LTC cash-outs from your own Plisio account by itself. Crypto that was sent can&apos;t be taken back, so keep only a few days of payouts in there.</Head>

      <div className={`${box} mb-3 flex items-center justify-between gap-4 px-4 py-3`}>
        <span><b className="font-semibold">Send LTC automatically</b><span className="block text-[13px] text-gray-500">{s.enabled ? "On: requests within your limits are sent right away" : "Off: you pay every request by hand"}</span></span>
        <Switch name="Send LTC automatically" on={s.enabled} onChange={(enabled) => put({ enabled }, enabled ? "Automatic LTC payouts are on." : "Automatic LTC payouts are off.")} />
      </div>

      <dl className={`${box} mb-3 grid grid-cols-2 gap-x-4 px-4 py-3`}>
        <Figure k="In your Plisio account">{d.balance === null ? "Unknown" : `${d.balance} LTC`}</Figure>
        <Figure k="Sent in 24 hours">{usd(d.day)}</Figure>
      </dl>

      <div className={`${box} mb-3 divide-y divide-line px-4`}>
        <Secret title="Plisio key" has={d.hasKey} problem={d.problem} help="In Plisio: API, your site, Secret key. Treat it like cash." onSave={(key) => put({ key }, key ? "Key saved." : "Key removed.")} />
        <Secret title="Fixed address relay" has={d.hasProxy} help="Plisio only accepts payouts from addresses you list there, and this site's address changes. Paste the link of a static IP service here, and list its addresses in Plisio." onSave={(proxy) => put({ proxy }, proxy ? "Relay saved." : "Relay removed.")} />
      </div>

      <form className={`${box} px-4 py-4`} onSubmit={(e) => { e.preventDefault(); put({ method_id: f.method ? Number(f.method) : null, max_cents: dollars(f.max), day_cents: dollars(f.day) }, "Saved."); }}>
        <div className="grid gap-3 sm:grid-cols-3">
          <label className={label}>Your LTC option<select className={`${input} mt-1`} value={f.method} onChange={(e) => setF({ ...f, method: e.target.value })}><option value="">Choose</option>{d.options.map((o) => <option key={o.id} value={o.id}>{o.name}</option>)}</select></label>
          <label className={label}>Most per payout ($)<input className={`${input} mt-1`} type="number" min="0.01" step="0.01" value={f.max} onChange={(e) => setF({ ...f, max: e.target.value })} /></label>
          <label className={label}>Most in 24 hours ($)<input className={`${input} mt-1`} type="number" min="0.01" step="0.01" value={f.day} onChange={(e) => setF({ ...f, day: e.target.value })} /></label>
        </div>
        <button className={`${btn} mt-3`}>Save</button>
        <div className={`mt-4 flex items-center justify-between gap-4 border-t ${HAIR} pt-3`}>
          <span>A member&apos;s first cash-out waits for you</span>
          <Switch name="A member's first cash-out waits for you" on={s.first_waits} onChange={(first_waits) => put({ first_waits }, "Saved.")} />
        </div>
        <p className="mt-3 text-[13px] text-gray-500">Flagged members, an address that another member used first, and anything above a limit also wait for you in Cash-outs.</p>
      </form>
    </>
  );
}

function Secret({ title, has, problem, help, onSave }: { title: string; has: boolean; problem?: string; help: string; onSave: (v: string) => Promise<boolean | void> }) {
  const [v, setV] = useState<string | null>(null); // null = the form is closed
  return (
    <div className="py-3">
      <div className="flex flex-wrap items-center justify-between gap-x-5 gap-y-2">
        <div className="min-w-[220px] flex-1">
          <p className="flex flex-wrap items-center gap-x-3"><b className="font-semibold">{title}</b><Status tone={problem ? "bad" : has ? "good" : "wait"}>{problem ? "Not working" : has ? "Saved" : "Missing"}</Status></p>
          <p className="text-[13px] text-gray-500">{problem || help}</p>
        </div>
        {v === null && <button type="button" className={btn2} onClick={() => setV("")}>{has ? "Change" : "Add"}</button>}
      </div>
      {v !== null && (
        <form className="mt-3 flex flex-wrap gap-2" onSubmit={async (e) => { e.preventDefault(); if ((await onSave(v.trim())) !== false) setV(null); }}>
          <input autoFocus type="password" autoComplete="off" data-1p-ignore aria-label={title} className={`${input} min-w-[200px] flex-1`} value={v} onChange={(e) => setV(e.target.value)} />
          <button className={btn}>{v.trim() || !has ? "Save" : "Remove"}</button>
          <button type="button" className={btn2} onClick={() => setV(null)}>Cancel</button>
        </form>
      )}
    </div>
  );
}
