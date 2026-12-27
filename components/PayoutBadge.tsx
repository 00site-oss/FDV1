/* eslint-disable @next/next/no-img-element */
import React from "react";
import { resolveLogo, subLabel } from "@/lib/payoutLogos";

/** One-colour brand icon drawn in a given colour. */
function Mono({ icon, color, size = 26 }: { icon: string; color: string; size?: number }) {
  const url = `url(/pay/${icon}.svg)`;
  return (
    <span
      aria-hidden
      className="shrink-0"
      style={{ width: size, height: size, background: color, WebkitMaskImage: url, maskImage: url, WebkitMaskSize: "contain", maskSize: "contain", WebkitMaskRepeat: "no-repeat", maskRepeat: "no-repeat", WebkitMaskPosition: "center", maskPosition: "center" }}
    />
  );
}

/** Logo and name of a cash-out option, on white (homepage, footer, Cash out, admin). `className` sets the height. */
export default function PayoutBadge({ name, logo, className = "" }: { name: string; logo?: string | null; className?: string }) {
  const d = resolveLogo(name, logo);
  const box = `flex max-w-full items-center justify-center gap-2 overflow-hidden text-ink ${className}`;

  if (!d) return <span className={box}><span className="truncate text-[16px] font-bold">{name}</span></span>;

  if (d.kind === "image") return <span className={box}><img src={d.url} alt={name} className="max-h-[30px] max-w-full object-contain" /></span>;

  if (d.kind === "flycredits") return <span className={box} title={name}><img src="/mark.svg" alt="" className="h-[22px] w-auto shrink-0" /><span className="min-w-0 text-left text-[15px] font-bold leading-[1.1] sm:text-[16px]">FlyDollar Credits</span></span>;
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
    return <span className={box} title={name}><span className="text-[22px] font-black tracking-tight"><span>PAY</span><span className="text-[#0A80D6]">EER</span></span></span>;

  if (d.kind === "perfectmoney")
    return (
      <span className={box} title={name}>
        <span className="text-center leading-none">
          <span className="block font-serif text-[16px] text-[#C8102E]">Perfect Money</span>
          <span className="block text-[7px] italic text-gray-500">just perfect</span>
        </span>
      </span>
    );

  if (d.kind === "coin")
    return <span className={box} title={name}><img src={`/pay/${d.icon}.svg`} alt={name} className="h-[30px] w-[30px]" /></span>;

  const sub = subLabel(name, d);
  return (
    <span className={box} title={name}>
      {d.color ? <Mono icon={d.icon!} color={d.color} /> : <img src={`/pay/${d.icon}.svg`} alt="" className="h-[28px] w-[28px] shrink-0" />}
      <span className="min-w-0 leading-tight">
        <span className="block truncate text-[16px] font-bold">{d.label}</span>
        {sub && <span className="block truncate text-[12px] leading-3 font-semibold text-gray-600">{sub}</span>}
      </span>
    </span>
  );
}
