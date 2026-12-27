"use client";

import React, { useEffect, useState } from "react";
import { SITE_HOST, hostOf, isOfficial, plainCfn } from "@/lib/site";
import PageTitle from "./PageTitle";
import RowArrow from "./RowArrow";
import Shell from "./Shell";
import { useStats } from "./useStats";

const TIPS = [
  { q: "Look at the address", a: `The real site is always at ${SITE_HOST}. Look at the part just before the first single slash: an address such as ${SITE_HOST}.example.com belongs to someone else.` },
  { q: "Press the tag", a: "Anyone can copy a picture or a number. Our tag has to open this page, on our address. If it opens something else, or nothing, the site is a copy." },
  { q: "Protect your password", a: "Only log in on our address. We never ask for your password in chat, by email or in a message." },
  { q: "You used a copy?", a: "Log in here and write to us under Support right away, so we can protect your account. If you use the same password anywhere else, change it there." },
  { q: "Report a copy", a: "Log in and send us its address under Support in the chat panel." },
];

/** The certificate with its number (CFN#), a check for addresses and numbers, and how to spot a copy. */
export default function Authenticity() {
  const stats = useStats();
  const cert = stats?.certificate;
  const [from, setFrom] = useState(""); // the other site whose tag was pressed
  useEffect(() => {
    if (!new URLSearchParams(location.search).has("tag") || !document.referrer) return;
    const h = hostOf(document.referrer);
    if (h && !isOfficial(h)) setFrom(h);
  }, []);

  return (
    <Shell>
      <PageTitle>Authenticity</PageTitle>
      {from && (
        <p role="alert" className="mb-3 border border-[#FF6B7A] bg-[#5A1020] px-4 py-3">
          <b>You came from {from}. That address is not FlyDollar.</b> If it looked like our site, it is a copy: don&apos;t log in there. You are on the real site now.
        </p>
      )}

      <section aria-label="Certificate" className="gl-win p-1.5">
        <div className="relative overflow-hidden border border-[#6A7077] px-4 py-5 md:px-6">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/mark.svg" alt="" className="pointer-events-none absolute -bottom-8 -right-6 w-[190px] -rotate-12 opacity-[.08]" />
          <div className="relative flex items-center gap-4 border-b border-line pb-4">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/mark.svg" alt="" className="h-11 w-auto" />
            <div>
              <h2 className="text-[21px] leading-tight">Certificate of authenticity</h2>
              <p className="text-gray-600">This is the original FlyDollar website.</p>
            </div>
          </div>
          <dl className="relative mt-4 grid gap-x-6 gap-y-3 sm:grid-cols-2">
            <Line k="Certificate number"><span className="font-mono text-[19px] font-bold text-gold">{!stats ? "…" : cert ? `CFN# ${cert.cfn}` : "Not published yet"}</span></Line>
            <Line k="Only real address">{SITE_HOST}</Line>
            <Line k="Owner">FlyDollar</Line>
            {cert?.issued && <Line k="Issued">{new Date(`${cert.issued}T12:00:00Z`).toLocaleDateString("en-US", { timeZone: "UTC", month: "long", day: "numeric", year: "numeric" })}</Line>}
          </dl>
          <p className="relative mt-5 inline-block border-2 border-[#E0364B] px-3 py-1 font-head text-[15px] uppercase tracking-[.06em] text-[#FF8593]">Copying prohibited</p>
          <p className="relative mt-2 max-w-[62ch] text-[13px] text-gray-600">The FlyDollar name, logo, pages and this certificate may not be copied or used on another site. The number is only valid together with our address.</p>
        </div>
      </section>

      <Check cfn={cert?.cfn} loading={!stats} />

      <h2 className="gl-title -mx-3 mt-4 flex md:-mx-4"><span className="gl-head px-3 py-1.5 text-[17px] md:px-4 md:pr-8">How to spot a copy</span></h2>
      <div className="-mx-3 -mb-3 md:-mx-4 md:-mb-4">
        {TIPS.map((t) => (
          <details key={t.q} className="group">
            <summary className="gl-row flex min-h-[38px] cursor-pointer list-none items-center gap-3 px-3 py-1.5 text-[16px] md:px-4 [&::-webkit-details-marker]:hidden"><RowArrow />{t.q}</summary>
            <p className="max-w-[72ch] px-3 py-2.5 text-gray-700 md:px-4">{t.a}</p>
          </details>
        ))}
      </div>
    </Shell>
  );
}

const Line = ({ k, children }: { k: string; children: React.ReactNode }) => (
  <div><dt className="text-[13px] text-gray-500">{k}</dt><dd className="break-words text-[16px] font-semibold">{children}</dd></div>
);

/** Paste an address or a CFN#: is it ours? */
function Check({ cfn, loading }: { cfn?: string; loading: boolean }) {
  const [text, setText] = useState("");
  const [r, setR] = useState<{ ok: boolean; text: string } | null>(null);
  const check = (e: React.FormEvent) => {
    e.preventDefault();
    const typed = plainCfn(text);
    const host = hostOf(text);
    if (cfn && typed && typed === plainCfn(cfn)) setR({ ok: true, text: `CFN# ${cfn} is our number. A copy can show it too, so check that the address is ${SITE_HOST}.` });
    else if (host) setR(isOfficial(host) ? { ok: true, text: `${host} is the real FlyDollar.` } : { ok: false, text: `${host} is not FlyDollar. Don't log in there.` });
    else setR({ ok: false, text: cfn ? "That is not our number or address." : "That is not our address." });
  };
  return (
    <form onSubmit={check} className="mt-4">
      <label className="block font-semibold">
        Check a site or a CFN#
        <span className="mt-1 flex gap-2">
          <input value={text} onChange={(e) => { setText(e.target.value); setR(null); }} maxLength={300} autoComplete="off" autoCapitalize="none" spellCheck={false} placeholder="Paste its address or number" className="gl-field h-10 min-w-0 flex-1 px-3 text-[16px] font-normal outline-none md:text-[15px]" />
          <button disabled={!text.trim() || loading} className="gl-key px-6 text-[15px]">Check</button>
        </span>
      </label>
      {r && <p role="status" className={`mt-2 break-words px-3 py-2 font-semibold ${r.ok ? "bg-emerald-500/20 text-emerald-300" : "bg-[#7A1526]/70 text-[#FFD5DA]"}`}>{r.text}</p>}
    </form>
  );
}
