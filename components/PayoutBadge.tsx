/* eslint-disable @next/next/no-img-element */
import React from "react";
import { resolveLogo, subLabel } from "@/lib/payoutLogos";

/** White logo card for a cash-out option (footer row and Cash Out page). */
export default function PayoutBadge({ name, logo, className = "" }: { name: string; logo?: string | null; className?: string }) {
  const d = resolveLogo(name, logo);
  const box = `flex h-[52px] w-[136px] items-center justify-center gap-2 overflow-hidden rounded-md border border-black/10 bg-white px-2.5 shadow-[0_2px_6px_rgba(0,0,0,.35)] ${className}`;

  if (!d) return <span className={box}><span className="truncate text-[15px] font-extrabold text-[#1f2328]">{name}</span></span>;

  if (d.kind === "image") return <span className={box}><img src={d.url} alt={name} className="max-h-[38px] max-w-full object-contain" /></span>;

  if (d.kind === "multi")
    return (
      <span className={box} title={name}>
        <span className="grid grid-cols-4 gap-[3px]">
          {["doge", "trx", "matic", "usdt", "btc", "eth", "ltc", "bnb"].map((c) => (
            <img key={c} src={`/pay/${c}.svg`} alt="" className="h-[19px] w-[19px]" />
          ))}
        </span>
      </span>
    );

  if (d.kind === "payeer")
    return <span className={box} title={name}><span className="text-[26px] font-black tracking-tight"><span className="text-[#3a3a3a]">PAY</span><span className="text-[#1f8ad7]">EER</span></span></span>;

  if (d.kind === "perfectmoney")
    return (
      <span className={box} title={name}>
        <span className="text-center leading-none">
          <span className="block font-serif text-[16px] text-[#d6001c]">Perfect Money</span>
          <span className="block text-[7px] italic text-[#333]">just perfect</span>
        </span>
      </span>
    );

  if (d.kind === "amazon")
    return (
      <span className={box} title={name}>
        <span className="text-center leading-none">
          <span className="block text-[20px] font-bold tracking-tight text-[#131921]">amazon</span>
          <span className="block text-[10px] font-semibold text-[#e47911]">gift card</span>
        </span>
      </span>
    );

  if (d.kind === "coin")
    return <span className={box} title={name}><img src={`/pay/${d.icon}.svg`} alt={name} className="h-[40px] w-[40px]" /></span>;

  const sub = subLabel(name, d);
  return (
    <span className={box} title={name}>
      <img src={`/pay/${d.icon}.svg`} alt="" className="h-[28px] w-[28px] shrink-0" />
      <span className="min-w-0 leading-tight">
        <span className="block truncate text-[15px] font-bold" style={{ color: d.color }}>{d.label}</span>
        {sub && <span className="block truncate text-[10px] font-semibold text-[#6b7280]">{sub}</span>}
      </span>
    </span>
  );
}
