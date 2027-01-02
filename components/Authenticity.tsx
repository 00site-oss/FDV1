"use client";

import React, { useEffect, useState } from "react";
import { SITE_HOST, hostOf, isOfficial, plainCfn } from "@/lib/site";
import PageTitle from "./PageTitle";
import Shell from "./Shell";
import { useStats } from "./useStats";

const TIPS = [
  { q: "Look at the address", a: `The real site is always at ${SITE_HOST}. Look at the part just before the first single slash: an address such as ${SITE_HOST}.example.com belongs to someone else.` },
  { q: "Press \"Authentic site\"", a: "It is at the bottom of every page. Anyone can copy a picture or a number, but this link has to open this page, on our address. If it opens something else, or nothing, the site is a copy." },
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
        <p role="alert" className="mb-3 rounded-[6px] bg-[#4A1626] text-[#FFC2C9] px-4 py-3">
          <b>You came from {from}. That address is not BNDBUX.</b> If it looked like our site, it is a copy: don&apos;t log in there. You are on the real site now.
        </p>
      )}

      <section aria-label="Certificate">
        <div className="relative overflow-hidden rounded-[12px] border border-line bg-pop px-4 py-5 md:px-5">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/mark.svg" alt="" className="pointer-events-none absolute -bottom-8 -right-6 w-[190px] -rotate-12 opacity-[.06]" />
          <div className="relative flex items-center gap-4 border-b border-line pb-4">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/mark.svg" alt="" className="h-11 w-auto" />
            <div>
              <h2 className="text-[21px] leading-tight">Certificate of authenticity</h2>
              <p className="text-gray-600">This is the original BNDBUX website.</p>
            </div>
          </div>
          <dl className="relative mt-4 grid gap-x-6 gap-y-3 sm:grid-cols-2">
            <Line k="Certificate number"><span className="font-mono text-[19px] font-bold text-gold">{!stats ? "…" : cert ? `CFN# ${cert.cfn}` : "Not published yet"}</span></Line>
            <Line k="Only real address">{SITE_HOST}</Line>
            <Line k="Owner">BNDBUX</Line>
            {cert?.issued && <Line k="Issued">{new Date(`${cert.issued}T12:00:00Z`).toLocaleDateString("en-US", { timeZone: "UTC", month: "long", day: "numeric", year: "numeric" })}</Line>}
          </dl>
          <p className="relative mt-5 inline-block rounded-[4px] border-2 border-brand-500 px-3 py-1 font-head text-[14px] font-bold text-red-300">Copying prohibited</p>
          <p className="relative mt-2 max-w-[62ch] text-[13px] text-gray-600">The BNDBUX name, logo, pages and this certificate may not be copied or used on another site. The number is only valid together with our address.</p>
        </div>
      </section>

      <Check cfn={cert?.cfn} loading={!stats} />

      <section className="mt-5 rounded-[12px] border border-line bg-pop px-4 py-4 md:px-5">
        <h2 className="mb-2 text-[17px] leading-tight">How to spot a copy</h2>
        {TIPS.map((t) => (
          <details key={t.q} className="group border-t border-line">
            <summary className="flex min-h-[46px] cursor-pointer list-none items-center justify-between gap-4 py-2 font-semibold hover:text-gold [&::-webkit-details-marker]:hidden">{t.q}
              <svg viewBox="0 0 24 24" aria-hidden className="h-4 w-4 shrink-0 text-gray-600 transition-transform group-open:rotate-180" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="M6 9l6 6 6-6" /></svg>
            </summary>
            <p className="max-w-[72ch] pb-3 text-gray-700">{t.a}</p>
          </details>
        ))}
      </section>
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
    else if (host) setR(isOfficial(host) ? { ok: true, text: `${host} is the real BNDBUX.` } : { ok: false, text: `${host} is not BNDBUX. Don't log in there.` });
    else setR({ ok: false, text: cfn ? "That is not our number or address." : "That is not our address." });
  };
  return (
    <form onSubmit={check} className="mt-4">
      <label className="block font-semibold">
        Check a site or a CFN#
        <span className="mt-1 flex gap-2">
          <input value={text} onChange={(e) => { setText(e.target.value); setR(null); }} maxLength={300} autoComplete="off" autoCapitalize="none" spellCheck={false} placeholder="Paste its address or number" className="h-11 rounded-[3px] border border-field bg-deep focus:border-gold min-w-0 flex-1 px-3 text-[16px] font-normal outline-none md:text-[15px]" />
          <button disabled={!text.trim() || loading} className="fd-btn px-6 text-[15px]">Check</button>
        </span>
      </label>
      {r && <p role="status" className={`mt-2 break-words px-3 py-2 font-semibold ${r.ok ? "bg-pine text-gold" : "bg-red-500/15 text-red-300"}`}>{r.text}</p>}
    </form>
  );
}
