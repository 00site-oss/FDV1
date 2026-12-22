"use client";

import React, { useState } from "react";
import Link from "next/link";

export type WallCardData = { slug: string; name: string; category: "offers" | "surveys" | "bonus"; logo?: string; is_new?: boolean };

/** Earn page card: big logo, NEW tag in the top-right corner, OPEN tab in the bottom-left. */
export default function OfferwallCard({
  w, href, onClick, action = "Open", className = "",
}: { w: WallCardData; href?: string; onClick?: () => void; action?: string; className?: string }) {
  const [broken, setBroken] = useState(false);
  const showImg = !!w.logo && !broken;
  const inner = (
    <>
      <span aria-hidden className="pointer-events-none absolute inset-0 bg-[radial-gradient(80%_70%_at_30%_40%,rgba(43,179,186,.14),transparent)] opacity-0 transition group-hover:opacity-100" />

      {w.is_new && (
        <span className="absolute right-0 top-0 rounded-bl-lg bg-[#e5202e] px-3 py-1 text-[11px] font-extrabold uppercase tracking-wider text-white shadow-[0_2px_10px_rgba(229,32,46,.45)]">
          New
        </span>
      )}

      <span className="relative flex h-full items-center px-5 pb-9 pt-7">
        {showImg ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={w.logo} alt={w.name} onError={() => setBroken(true)} className="max-h-[58px] max-w-[78%] object-contain drop-shadow-[0_2px_6px_rgba(0,0,0,.35)]" />
        ) : (
          <span className="truncate text-[28px] font-extrabold leading-none tracking-tight text-ink">{w.name}</span>
        )}
      </span>

      <span className="absolute bottom-0 left-0 flex items-center gap-1.5 rounded-tr-lg bg-brand-600 px-4 py-1.5 text-xs font-extrabold uppercase tracking-wider text-white shadow-[0_-2px_12px_rgba(43,179,186,.35)] transition group-hover:bg-brand-500">
        {action}
        <svg viewBox="0 0 24 24" className="h-3.5 w-3.5 transition group-hover:translate-x-0.5" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12h14M13 6l6 6-6 6" /></svg>
      </span>

      <span className="absolute bottom-1.5 right-3 text-[10px] font-semibold uppercase tracking-wider text-gray-500">
        {w.category === "surveys" ? "Surveys" : w.category === "bonus" ? "Bonus" : "Offers"}
      </span>
    </>
  );
  const cls = `group relative block h-[132px] overflow-hidden rounded-xl border-2 border-white/10 bg-white/[0.05] shadow-[0_6px_24px_rgba(0,0,0,.3)] backdrop-blur-md transition hover:-translate-y-0.5 hover:border-brand-400/70 ${className}`;
  if (href) return <Link href={href} className={cls} aria-label={`${action} ${w.name}`}>{inner}</Link>;
  if (onClick) return <button type="button" onClick={onClick} className={`${cls} w-full text-left`} aria-label={`${action} ${w.name}`}>{inner}</button>;
  return <div className={cls}>{inner}</div>;
}
