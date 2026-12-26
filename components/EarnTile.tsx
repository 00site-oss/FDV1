"use client";

import React, { useState } from "react";
import Link from "next/link";

export type EarnItem = {
  slug: string; name: string; category: "offers" | "surveys" | "bonus"; description?: string; logo?: string; is_new?: boolean;
  paused?: boolean; // shown with a lock, can't be opened
  logo_dark?: boolean | null; // the logo has dark lettering: shown light so it can be read here
};

const CARD = "relative flex h-[112px] min-w-0 flex-col items-center justify-center overflow-hidden rounded-[12px] border border-line bg-[#070B18]/90 px-4 text-center md:h-[124px]";

/** One card of the Earn page: just the logo in the middle. The whole card can be pressed. `caption` says what it is when the logo doesn't. */
export default function EarnTile({ w, href, onClick, caption }: { w: EarnItem; href?: string; onClick?: () => void; caption?: string }) {
  const [broken, setBroken] = useState("");
  const logo = w.logo && broken !== w.logo ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={w.logo}
      alt={w.name}
      onError={() => setBroken(w.logo!)}
      className="max-h-[32px] max-w-[min(190px,100%)] object-contain md:max-h-[44px]"
      style={w.logo_dark ? { filter: "invert(1) hue-rotate(180deg)" } : undefined}
    />
  ) : (
    <span className="line-clamp-2 break-words font-head text-[19px] font-bold leading-tight">{w.name}</span>
  );

  if (w.paused)
    return (
      <div role="group" aria-label={`${w.name}, temporarily disabled`} className={CARD}>
        <span aria-hidden className="absolute inset-0 flex items-center justify-center px-4 opacity-30 blur-[2px] grayscale">{logo}</span>
        <svg viewBox="0 0 24 24" aria-hidden className="relative h-6 w-6 text-gray-500" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><rect x="4.5" y="10.5" width="15" height="10" rx="2" /><path d="M8 10.5V7a4 4 0 0 1 8 0v3.5M12 14.5v2" /></svg>
        <span className="relative mt-1.5 text-[12px] font-bold uppercase leading-tight tracking-[.02em] text-gray-800 md:text-[13px]">Temporarily disabled</span>
      </div>
    );

  const inner = (
    <>
      {logo}
      {caption && <span className="mt-2 text-[13px] leading-tight text-gray-600">{caption}</span>}
      {w.is_new && <span className="absolute right-3 top-2.5 text-[12px] font-semibold leading-none text-gold">New</span>}
    </>
  );
  const cls = `${CARD} transition-colors hover:border-field hover:bg-panel-on`;
  if (href) return <Link href={href} title={w.description || undefined} className={cls} aria-label={`Open ${w.name}`}>{inner}</Link>;
  if (onClick) return <button type="button" onClick={onClick} className={cls} aria-label={`Open ${w.name}`}>{inner}</button>;
  return <div className={CARD}>{inner}</div>;
}
