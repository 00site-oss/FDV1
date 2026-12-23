"use client";

import React, { useState } from "react";
import Link from "next/link";
import NavIcon from "./NavIcon";

export type WallCardData = {
  slug: string; name: string; category: "offers" | "surveys" | "bonus"; logo?: string; is_new?: boolean;
  logo_dark?: boolean | null; // the logo has dark lettering: shown light so it can be read here
};

const KIND = {
  surveys: { label: "Surveys", accent: "#FF5468" },
  offers: { label: "Offers", accent: "#3FB6B4" },
  bonus: { label: "Bonus", accent: "#BFE8D0" },
};

/**
 * Dark card for a way to earn. With a logo: the partner's (or our own) logo in the middle.
 * With `icon` (homepage): a line icon and the name instead.
 */
export default function OfferwallCard({
  w, href, onClick, action = "Open", text, icon,
}: { w: WallCardData; href?: string; onClick?: () => void; action?: string; text?: string; icon?: string }) {
  const [broken, setBroken] = useState("");
  const k = KIND[w.category];
  const inner = (
    <>
      {!icon && (
        <span className="flex w-full items-center justify-between gap-2 text-[13px] font-semibold">
          <span className="text-gray-600">{w.slug === "game" ? "Game" : w.slug === "bonus" ? "Bonus code" : k.label}</span>
          {w.is_new && <span className="rounded-[3px] bg-mint-note px-1.5 text-[12px] leading-[18px] text-mint-ink">New</span>}
        </span>
      )}
      <span className="flex w-full flex-1 flex-col items-center justify-center gap-2 text-center">
        {icon && <span style={{ color: k.accent }}><NavIcon name={icon} className="h-9 w-9" /></span>}
        {w.logo && broken !== w.logo ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={w.logo}
            alt={w.name}
            onError={() => setBroken(w.logo!)}
            className="h-[38px] w-auto max-w-[88%] object-contain md:h-[44px]"
            style={w.logo_dark ? { filter: "invert(1) hue-rotate(180deg)" } : undefined}
          />
        ) : (
          <span className="line-clamp-2 max-w-full break-words font-head text-[18px] font-bold leading-tight">{w.name}</span>
        )}
        {text && <span className="text-[13px] text-gray-700">{text}</span>}
      </span>
      <span className="w-full rounded-[5px] bg-panel-on py-2 text-center font-head text-[13px] font-bold transition-colors group-hover:bg-brand-600">{action}</span>
    </>
  );
  const cls =
    "group flex min-h-[172px] w-full flex-col items-center gap-3 rounded-[8px] border border-line border-t-[3px] bg-[#16050A] p-3 text-[14px] transition-colors hover:border-[#8A3444] hover:bg-[#1C070D] md:p-3.5";
  const style = { borderTopColor: k.accent };
  const label = `${action} ${w.name}`;
  if (href) return <Link href={href} className={cls} style={style} aria-label={label}>{inner}</Link>;
  if (onClick) return <button type="button" onClick={onClick} className={cls} style={style} aria-label={label}>{inner}</button>;
  return <div className={cls} style={style}>{inner}</div>;
}
