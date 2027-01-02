/* eslint-disable @next/next/no-img-element */
import React from "react";
import { resolveLogo, subLabel } from "@/lib/payoutLogos";

/** One-colour brand icon drawn in a given colour (so they all show on the dark site). */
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

/** Logo card for a cash-out option (footer row, Cash Out page, admin). */
export default function PayoutBadge({ name, logo, className = "" }: { name: string; logo?: string | null; className?: string }) {
  const d = resolveLogo(name, logo);
  const box = `flex h-[52px] w-[136px] items-center justify-center gap-2 overflow-hidden border rounded-[6px] border-line bg-deep px-2.5 ${className}`;

  if (!d) return <span className={box}><span className="truncate text-[15px] font-extrabold text-ink">{name}</span></span>;

  if (d.kind === "image") return <span className={box}><img src={d.url} alt={name} className="max-h-[38px] max-w-full rounded-[5px] bg-transparent object-contain px-2 py-1" /></span>;

  if (d.kind === "flycredits")
    // eslint-disable-next-line @next/next/no-img-element
    return <span className={box}><img src="/credits-logo.svg" alt="BNDBUX Credits" className="max-h-[40px] max-w-full object-contain" /></span>;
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
    return <span className={box} title={name}><span className="text-[26px] font-black tracking-tight"><span className="text-ink">PAY</span><span className="text-[#3aa0ef]">EER</span></span></span>;

  if (d.kind === "perfectmoney")
    return (
      <span className={box} title={name}>
        <span className="text-center leading-none">
          <span className="block font-serif text-[16px] text-[#ff3b4e]">Perfect Money</span>
          <span className="block text-[7px] italic text-gray-500">just perfect</span>
        </span>
      </span>
    );

  if (d.kind === "coin")
    return <span className={box} title={name}><img src={`/pay/${d.icon}.svg`} alt={name} className="h-[40px] w-[40px]" /></span>;

  const sub = subLabel(name, d);
  return (
    <span className={box} title={name}>
      {d.color ? <Mono icon={d.icon!} color={d.color} /> : <img src={`/pay/${d.icon}.svg`} alt="" className="h-[28px] w-[28px] shrink-0" />}
      <span className="min-w-0 leading-tight">
        <span className="block truncate text-[15px] font-bold text-ink">{d.label}</span>
        {sub && <span className="block truncate text-[11px] font-semibold text-gray-600">{sub}</span>}
      </span>
    </span>
  );
}
