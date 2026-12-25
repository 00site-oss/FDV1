"use client";

import React, { useState } from "react";
import Link from "next/link";

export type EarnItem = {
  slug: string; name: string; category: "offers" | "surveys" | "bonus"; description?: string; logo?: string; is_new?: boolean;
  logo_dark?: boolean | null; // the logo has dark lettering: shown light so it can be read here
};

/** A box of the table; the table itself draws the left and top lines. */
export const EARN_CELL = "relative min-h-[132px] min-w-0 border-b-2 border-r-2 border-brand-600 bg-panel-dark transition-colors";
const KIND = { surveys: "Surveys", offers: "Offers", bonus: "" };

/** One box in the table of ways to earn: logo at the top, what it is, and a button tab in the corner. The whole box can be pressed. */
export default function EarnTile({ w, href, onClick, action = "Open" }: { w: EarnItem; href?: string; onClick?: () => void; action?: string }) {
  const [broken, setBroken] = useState("");
  const inner = (
    <>
      <span className="flex h-9 w-full items-center">
        {w.logo && broken !== w.logo ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={w.logo}
            alt={w.name}
            onError={() => setBroken(w.logo!)}
            className="max-h-[34px] max-w-[min(132px,100%)] object-contain object-left"
            style={w.logo_dark ? { filter: "invert(1) hue-rotate(180deg)" } : undefined}
          />
        ) : (
          <span className="line-clamp-2 break-words font-head text-[15px] font-bold leading-tight">{w.name}</span>
        )}
      </span>
      <span className="mt-2 text-[13px] leading-snug text-gray-700">
        {w.description || KIND[w.category]}
        {w.is_new && <span className="ml-2 text-[12px] font-semibold text-mint">New</span>}
      </span>
      <span className="absolute bottom-0 right-0 min-w-[84px] rounded-tl-[8px] border-l-2 border-t-2 border-[#2C7A78] bg-panel-on px-3 py-1.5 text-center text-[13px] font-semibold transition-colors group-hover:border-brand-600 group-hover:bg-brand-600">{action}</span>
    </>
  );
  const cls = `${EARN_CELL} group flex flex-col items-start p-3 pb-12 text-left md:p-3.5 md:pb-12`;
  const label = `${action} ${w.name}`;
  if (href) return <Link href={href} className={`${cls} hover:bg-panel`} aria-label={label}>{inner}</Link>;
  if (onClick) return <button type="button" onClick={onClick} className={`${cls} hover:bg-panel`} aria-label={label}>{inner}</button>;
  return <div className={cls}>{inner}</div>;
}
