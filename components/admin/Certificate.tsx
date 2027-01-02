"use client";

import React, { useEffect, useState } from "react";
import { api } from "@/lib/client";
import { Head, Loading, Status, Switch, box, btn, btn2, input, label, type SectionProps } from "./ui";

type Cert = { cfn: string; issued: string; shown: boolean };

/** The certificate number (CFN#) for the Authenticity page and the "Authentic site" link on every page. */
export default function Certificate({ act }: SectionProps) {
  const [f, setF] = useState<Cert | null>(null);
  const [saved, setSaved] = useState("");
  const load = async () => { const d = await api<Cert>("/api/admin/certificate"); setF(d); setSaved(JSON.stringify(d)); };
  useEffect(() => { load().catch(() => {}); }, []);

  if (!f) return <><Head title="Authenticity" /><Loading /></>;
  const dirty = JSON.stringify(f) !== saved;
  const save = () => act(async () => { await api("/api/admin/certificate", { method: "PUT", body: f }); await load(); return "Certificate saved."; });
  const live = JSON.parse(saved) as Cert;

  return (
    <>
      <Head title="Authenticity" action={<div className="flex items-center gap-3">{dirty && <Status tone="wait">Not saved yet</Status>}<button type="button" className={btn} disabled={!dirty} onClick={save}>Save</button></div>}>
        Your certificate number. It shows on the Authenticity page and as a tag at the bottom of every page, so members can tell your site from a copy.
      </Head>
      <div className={`${box} grid gap-3 px-4 py-4 sm:grid-cols-2`}>
        <label className={label}>Your CFN#<input className={`${input} mt-1`} maxLength={50} placeholder="Type your number" value={f.cfn} onChange={(e) => setF({ ...f, cfn: e.target.value, shown: !f.cfn && !!e.target.value ? true : f.shown })} /></label>
        <label className={label}>Issued on (optional)<input className={`${input} mt-1 [color-scheme:dark]`} type="date" value={f.issued} onChange={(e) => setF({ ...f, issued: e.target.value })} /></label>
        <div className="flex items-center justify-between gap-4 sm:col-span-2">
          <p className="text-[14px]">Show the number and the tag</p>
          <Switch on={f.shown} name="Show the number and the tag" onChange={(v) => setF({ ...f, shown: v })} />
        </div>
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-3">
        <Status tone={live.cfn && live.shown ? "good" : "off"}>{live.cfn && live.shown ? `Members see CFN# ${live.cfn}` : live.cfn ? "Hidden from members" : "No number yet, the tag is hidden"}</Status>
        <a href="/authenticity.cgi" target="_blank" className={btn2}>Open the page</a>
      </div>
    </>
  );
}
