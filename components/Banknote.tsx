import React from "react";

/** A balance printed on a banknote: dollars large, points below, and any buttons. */
export default function Banknote({ points, children }: { points: number; children?: React.ReactNode }) {
  const p = Math.floor(points);
  const cents = Math.trunc(p / 10); // 1,000 points = $1
  const dollars = (Math.abs(cents) / 100).toLocaleString("en-US", { minimumFractionDigits: 2 });
  return (
    <section aria-label="Your balance" className="fd-note flex flex-wrap items-end justify-between gap-x-10 gap-y-6 px-9 py-10 sm:px-12 sm:py-12">
      <div>
        <p className="text-[clamp(56px,10vw,128px)] font-extrabold leading-[0.86] tracking-[-0.05em]">{cents < 0 ? "−" : ""}${dollars}</p>
        <p className="mt-4 text-[20px] font-semibold">{p.toLocaleString()} points</p>
      </div>
      {children && <div className="relative flex flex-wrap gap-3">{children}</div>}
    </section>
  );
}
