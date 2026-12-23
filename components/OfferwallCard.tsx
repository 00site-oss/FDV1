"use client";

import React, { useState } from "react";
import Link from "next/link";

export type WallCardData = { slug: string; name: string; category: "offers" | "surveys" | "bonus"; logo?: string; is_new?: boolean };

/** Colours, flat icon and its long shadow for each kind of tile. */
const LOOK = {
  surveys: { title: "Surveys", bg: "#D9172F", dark: "#B31027", ink: "#FFFFFF", icon: "M104 60h62v86h-62zM122 50h26v18h-26z", shadow: "M166 60l140 140v90H190L104 146z", mark: "M116 88h38M116 106h38M116 124h24" },
  offers: { title: "Offers", bg: "#17686D", dark: "#105256", ink: "#FFFFFF", icon: "M110 50h50v98h-50z", shadow: "M160 50l150 150v100H262L110 148z", mark: "M126 84l20 14-20 14z" },
  game: { title: "Game", bg: "#BFE8D0", dark: "#9FD3B6", ink: "#06282C", icon: "M100 62h34v34h-34zM140 62h34v34h-34zM100 102h34v34h-34zM140 102h34v34h-34z", shadow: "M174 62l130 130v90H246L100 136z", mark: "" },
  tasks: { title: "Quick tasks", bg: "#5A1F6B", dark: "#481556", ink: "#FFFFFF", icon: "M140 62a42 42 0 1 0 .01 0z", shadow: "M170 74l150 150v80H230L110 134z", mark: "M140 80v26l17 13" },
  bonus: { title: "Bonus code", bg: "#5A1F6B", dark: "#481556", ink: "#FFFFFF", icon: "M98 84h78v62H98zM92 66h90v22H92z", shadow: "M182 66l130 130v90H238L98 146z", mark: "M137 66v80" },
};

/** Earn page tile: what it is, the partner (logo or name), and one button. */
export default function OfferwallCard({
  w, href, onClick, action = "Open", text,
}: { w: WallCardData; href?: string; onClick?: () => void; action?: string; text?: string }) {
  const [broken, setBroken] = useState(false);
  const l = LOOK[w.slug === "game" || w.slug === "tasks" ? w.slug : w.category];
  const inner = (
    <>
      <svg viewBox="0 0 200 200" aria-hidden className="absolute bottom-0 right-0 h-[68%] md:h-full">
        <path d={l.shadow} fill={l.dark} />
        <path d={l.icon} fill={l.ink} />
        {l.mark && <path d={l.mark} fill="none" stroke={l.bg} strokeWidth="7" />}
      </svg>
      <span className="relative block max-w-[calc(100%-60px)]">
        <span className="flex flex-wrap items-center gap-x-2 font-head text-[16px] font-bold leading-tight md:text-[17px]">
          {w.slug === "apps" ? w.name : l.title}
          {w.is_new && <span className="bg-white px-1.5 text-[12px] leading-[18px] text-[#260A11]">New</span>}
        </span>
        {w.logo && !broken && !text ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={w.logo} alt={w.name} onError={() => setBroken(true)} className="mt-2 max-h-[30px] max-w-full object-contain object-left" />
        ) : (
          <span className="mt-1 line-clamp-2 block break-words">{text ?? w.name}</span>
        )}
      </span>
      <span className="relative self-start border-2 border-current px-3 py-0.5 font-head text-[13px] font-bold transition-colors group-hover:border-white group-hover:bg-white group-hover:text-[#260A11]" style={{ borderRadius: 3 }}>{action}</span>
    </>
  );
  const cls = "group relative flex min-h-[134px] w-full flex-col justify-between gap-3 overflow-hidden px-4 py-3.5 text-left text-[14px] shadow-[0_2px_5px_rgba(0,0,0,.35)]";
  const style = { background: l.bg, color: l.ink };
  const label = `${action} ${w.name}`;
  if (href) return <Link href={href} className={cls} style={style} aria-label={label}>{inner}</Link>;
  if (onClick) return <button type="button" onClick={onClick} className={cls} style={style} aria-label={label}>{inner}</button>;
  return <div className={cls} style={style}>{inner}</div>;
}
