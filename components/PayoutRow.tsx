"use client";

import React from "react";
import Link from "next/link";
import PayoutBadge from "./PayoutBadge";
import { useAuth } from "./providers/AuthProvider";
import { useStats } from "./useStats";

/** The cash-out options the admin has switched on. Each opens Cash out with that option picked (guests go to sign up). */
export default function PayoutRow() {
  const { user } = useAuth();
  const methods = useStats()?.payoutMethods ?? [];
  if (!methods.length) return null;
  const n = methods.length;
  const cols = n <= 5 ? n : Math.min(5, Math.ceil(n / 2)); // 6 options: 3 + 3
  return (
    <section aria-label="Cash-out options" className="fd-payouts" style={{ "--cols": cols } as React.CSSProperties}>
      {methods.map((m) => (
        <Link key={m.id} href={user ? `/wallet?option=${m.id}` : "/signup"} className="flex min-h-[70px] flex-col items-center justify-center gap-0.5 bg-panel px-2 py-2 transition-colors hover:bg-panel-on">
          <PayoutBadge name={m.name} logo={m.logo} className="!h-[34px] !w-auto max-w-full !border-0 !bg-transparent !px-0 [&_img]:!max-h-[30px]" />
          <span className="text-[13px] text-gray-700">From {m.from.toLocaleString()} points</span>
        </Link>
      ))}
    </section>
  );
}
