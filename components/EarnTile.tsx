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
  logo_dark?: boolean | null; // the logo has dark lettering: shown light on the navy
};

const CARD = "flex w-full min-w-0 flex-col overflow-hidden p-2 text-left fd-card";

/** One card of the Earn page: the logo on navy, under it what it is. The whole card can be pressed. `caption` replaces the partner's description. */
export default function EarnTile({ w, href, onClick, caption }: { w: EarnItem; href?: string; onClick?: () => void; caption?: string }) {
  const [broken, setBroken] = useState("");
  const needs = RANKS[(w.min_tier ?? 0) - 1];
  const shut = w.paused || (needs && w.locked);
  const inner = (
    <>
      <span className={`relative flex h-[88px] w-full items-center justify-center rounded-[10px] px-4 text-white ${shut ? "bg-gray-400" : "bg-navy"}`}>
        {w.logo && broken !== w.logo ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={w.logo} alt={w.name} onError={() => setBroken(w.logo!)}
            className={`max-h-[34px] max-w-[min(170px,100%)] object-contain ${shut ? "opacity-70" : ""}`}
            style={w.logo_dark ? { filter: "invert(1) hue-rotate(180deg)" } : undefined}
          />
        ) : <span className="line-clamp-2 break-words text-center text-[19px] font-bold leading-tight">{w.name}</span>}
        {w.is_new && !shut && <span className="absolute right-2 top-2 rounded bg-red px-1.5 text-[12px] font-bold leading-5">New</span>}
        {needs && !shut && <span title={`For ${needs.name} rank and higher`} className="absolute left-2 top-2"><Medal solid color={needs.color} className="h-6 w-6" /></span>}
      </span>
      <span className="block px-2 pb-1.5 pt-2.5">
        <span className={`block truncate font-bold ${shut ? "text-gray-600" : ""}`}>{w.name}</span>
        <span className="flex items-center gap-1.5 text-[14px] leading-5 text-gray-600">
          {w.paused ? "Disabled" : shut ? <><Medal solid color={needs.color} className="h-[18px] w-[18px]" />From {needs.name} rank</> : <span className="truncate">{caption ?? (w.description || (w.category === "surveys" ? "Surveys" : "Offers"))}</span>}
        </span>
      </span>
    </>
  );
  const live = `${CARD} transition-shadow hover:shadow-[0_0_0_2px_#2B51B8]`;
  if (w.paused) return <div role="group" aria-label={`${w.name}, disabled`} className={CARD}>{inner}</div>;
  if (shut) return <Link href="/profile.cgi" className={live} aria-label={`${w.name} opens from ${needs.name} rank. See your rank`}>{inner}</Link>;
  if (href) return <Link href={href} className={live} aria-label={`Open ${w.name}`}>{inner}</Link>;
  if (onClick) return <button type="button" onClick={onClick} className={live} aria-label={`Open ${w.name}`}>{inner}</button>;
  return <div className={CARD}>{inner}</div>;
}
