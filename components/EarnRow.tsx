"use client";

import React, { useState } from "react";
import Link from "next/link";

export type EarnItem = {
  slug: string; name: string; category: "offers" | "surveys" | "bonus"; description?: string; logo?: string; is_new?: boolean;
  logo_dark?: boolean | null; // the logo has dark lettering: shown light so it can be read here
};

const KIND = { surveys: "Surveys", offers: "Offers", bonus: "" };

/** One line in the list of ways to earn: logo, what it is, and a button. The whole line can be pressed. */
export default function EarnRow({ w, href, onClick, action = "Open" }: { w: EarnItem; href?: string; onClick?: () => void; action?: string }) {
  const [broken, setBroken] = useState("");
  const inner = (
    <>
      <span className="flex min-w-0 flex-1 flex-col gap-1 sm:flex-row sm:items-center sm:gap-6">
        <span className="flex h-9 w-[132px] shrink-0 items-center">
          {w.logo && broken !== w.logo ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={w.logo}
              alt={w.name}
              onError={() => setBroken(w.logo!)}
              className="max-h-[34px] max-w-full object-contain object-left"
              style={w.logo_dark ? { filter: "invert(1) hue-rotate(180deg)" } : undefined}
            />
          ) : (
            <span className="line-clamp-2 break-words font-head text-[15px] font-bold leading-tight">{w.name}</span>
          )}
        </span>
        <span className="min-w-0 leading-snug text-gray-700 max-sm:text-[13px] sm:flex-1">
          {w.description || KIND[w.category]}
          {w.is_new && <span className="ml-2 text-[12px] font-semibold text-mint">New</span>}
        </span>
      </span>
      <span className="w-[76px] shrink-0 rounded-[4px] bg-panel-on py-1.5 text-center text-[13px] font-semibold transition-colors group-hover:bg-brand-600">{action}</span>
    </>
  );
  const cls = "group flex min-h-[64px] w-full items-center gap-4 px-4 py-3 text-left transition-colors hover:bg-panel";
  const label = `${action} ${w.name}`;
  if (href) return <Link href={href} className={cls} aria-label={label}>{inner}</Link>;
  if (onClick) return <button type="button" onClick={onClick} className={cls} aria-label={label}>{inner}</button>;
  return <div className={cls}>{inner}</div>;
}
