/* eslint-disable @next/next/no-img-element */
import React from "react";
import { resolveLogo, subLabel } from "@/lib/payoutLogos";

/** One-colour brand icon drawn in a given colour (so dark logos stay visible on the dark site). */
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

/** See-through logo card for a cash-out option (footer row, Cash Out page, admin). */
export default function PayoutBadge({ name, logo, className = "" }: { name: string; logo?: string | null; className?: string }) {
  const d = resolveLogo(name, logo);
  const box = `flex h-[52px] w-[136px] items-center justify-center gap-2 overflow-hidden rounded-md border border-white/15 bg-white/[0.06] px-2.5 shadow-[0_2px_8px_rgba(0,0,0,.25),inset_0_1px_0_rgba(255,255,255,.08)] backdrop-blur-md ${className}`;

  if (!d) return <span className={box}><span className="truncate text-[15px] font-extrabold text-ink">{name}</span></span>;

  if (d.kind === "image") return <span className={box}><img src={d.url} alt={name} className="max-h-[38px] max-w-full object-contain" /></span>;

  if (d.kind === "flycredits")
    // eslint-disable-next-line @next/next/no-img-element
    return <span className={box}><img src="/credits-logo.png" alt="FlyDollar Credits" className="max-h-[40px] max-w-full object-contain" /></span>;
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

  if (d.kind === "amazon")
    return (
      <span className={box} title={name}>
        <span className="text-center leading-none">
          <span className="block text-[20px] font-bold tracking-tight text-ink">amazon</span>
          <span className="block text-[10px] font-semibold text-[#e47911]">gift card</span>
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
        {sub && <span className="block truncate text-[10px] font-semibold text-gray-500">{sub}</span>}
      </span>
    </span>
  );
}
