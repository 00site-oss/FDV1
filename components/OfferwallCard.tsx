"use client";

import React, { useState } from "react";
import Link from "next/link";

export type WallCardData = { slug: string; name: string; category: "offers" | "surveys" | "bonus"; logo?: string; is_new?: boolean };

/** Earn page card: what it is, the partner's logo, and one button. */
export default function OfferwallCard({
  w, href, onClick, action = "Open", className = "",
}: { w: WallCardData; href?: string; onClick?: () => void; action?: string; className?: string }) {
  const [broken, setBroken] = useState(false);
  const showImg = !!w.logo && !broken;
  const inner = (
    <>
      <span className="flex items-start justify-between gap-3 text-[16px] font-medium text-gray-700">
        {w.category === "surveys" ? "Surveys" : w.category === "bonus" ? "Bonus" : "Offers"}
        {w.is_new && <span className="bg-mint-note px-2.5 py-0.5 text-[15px] font-bold text-mint-ink">New</span>}
      </span>

      <span className="flex min-h-0 flex-1 items-center py-4">
        {showImg ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={w.logo} alt={w.name} onError={() => setBroken(true)} className="max-h-[58px] max-w-[80%] object-contain" />
        ) : (
          <span className="truncate text-[34px] font-extrabold leading-[1.1] tracking-[-0.04em]">{w.name}</span>
        )}
      </span>

      <span className="fd-btn self-start px-5 py-2 text-[16px] group-hover:bg-mint group-hover:text-[#2A0509]">{action}</span>
    </>
  );
  const cls = `group flex h-[196px] flex-col bg-surface p-5 text-left ${className}`;
  if (href) return <Link href={href} className={cls} aria-label={`${action} ${w.name}`}>{inner}</Link>;
  if (onClick) return <button type="button" onClick={onClick} className={`${cls} w-full`} aria-label={`${action} ${w.name}`}>{inner}</button>;
  return <div className={cls}>{inner}</div>;
}
