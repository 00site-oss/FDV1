"use client";

import React, { useState } from "react";
import Link from "next/link";
import Medal from "./Medal";
import { RANKS } from "@/lib/rank";

export type EarnItem = {
  slug: string; name: string; category: "offers" | "surveys" | "bonus"; description?: string; logo?: string; is_new?: boolean;
  min_tier?: number; // lowest rank that can open it, 0 = everyone
  locked?: boolean; // the member's rank is too low
  paused?: boolean; // shown faded as disabled, can't be opened
  logo_dark?: boolean | null; // the logo has dark lettering: shown light so it can be read here
};

/* Dark on purpose: partner logos are made for, or lightened for, a dark background. */
const CARD = "fd-dark relative flex h-[112px] min-w-0 flex-col items-center justify-center overflow-hidden rounded-[12px] border border-line bg-pop px-4 text-center md:h-[124px]";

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
      <div role="group" aria-label={`${w.name}, disabled`} className={CARD}>
        <span aria-hidden className="flex w-full items-center justify-center opacity-35 grayscale">{logo}</span>
        <span className="mt-2.5 text-[12px] font-bold uppercase leading-none tracking-[.06em] text-gray-700">Disabled</span>
      </div>
    );

  const needs = RANKS[(w.min_tier ?? 0) - 1];
  if (needs && w.locked)
    return (
      <Link href="/profile.cgi" className={`${CARD} transition-colors hover:border-field`} aria-label={`${w.name} opens from ${needs.name} rank. See your rank`}>
        <span aria-hidden className="flex w-full items-center justify-center opacity-40">{logo}</span>
        <span className="mt-2.5 flex items-center gap-1.5 text-[13px] font-semibold leading-none" style={{ color: needs.color }}><Medal color={needs.color} className="h-4 w-4" />From {needs.name} rank</span>
      </Link>
    );

  const inner = (
    <>
      {needs && <span title={`For ${needs.name} rank and higher`} className="absolute left-2.5 top-2"><Medal color={needs.color} className="h-[18px] w-[18px]" /></span>}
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
