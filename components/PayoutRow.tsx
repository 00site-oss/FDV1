"use client";

import React from "react";
import Link from "next/link";
import PayoutBadge from "./PayoutBadge";
import { useStats } from "./useStats";

/** The cash-out options the admin has switched on. Each opens Cash out with that option picked. */
export default function PayoutRow() {
  const methods = useStats()?.payoutMethods ?? [];
  if (!methods.length) return null;
  const cols = Math.min(5, methods.length);
  return (
    <section aria-label="Cash-out options" className="fd-payouts" style={{ "--cols": cols } as React.CSSProperties}>
      {methods.map((m) => (
        <Link key={m.id} href={`/wallet?option=${m.id}`} className="flex min-h-[70px] flex-col items-center justify-center gap-0.5 bg-panel px-2 py-2 transition-colors hover:bg-panel-on">
          <PayoutBadge name={m.name} logo={m.logo} className="!h-[34px] !w-auto max-w-full !border-0 !bg-transparent !px-0 [&_img]:!max-h-[30px]" />
          <span className="text-[13px] text-gray-700">From {m.from.toLocaleString()} points</span>
        </Link>
      ))}
    </section>
  );
}
