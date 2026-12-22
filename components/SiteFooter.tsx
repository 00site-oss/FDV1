"use client";

import React from "react";
import Link from "next/link";
import { useStats, usd } from "./useStats";

/** Styling for well-known cash-out options; anything else gets a neutral badge. */
function badge(name: string) {
  const n = name.toLowerCase();
  if (n.includes("paypal")) return { icon: "P", color: "#1d4fa0", bg: "#e9f0fb" };
  if (n.includes("payza")) return { icon: "P", color: "#2e8b3d", bg: "#eaf6ec" };
  if (n.includes("bitcoin") || n.includes("btc")) return { icon: "₿", color: "#e07b00", bg: "#fdf1e3" };
  if (n.includes("crypto") || n.includes("usdt") || n.includes("eth")) return { icon: "◆", color: "#5a3fb8", bg: "#efeafc" };
  if (n.includes("amazon")) return { icon: "a", color: "#2b2b2b", bg: "#fff4e0" };
  if (n.includes("gift")) return { icon: "🎁", color: "#b3262d", bg: "#fdeceb" };
  return { icon: "$", color: "#2b2b2b", bg: "#f1f1f3" };
}

/** Real stats, the cash-out options the admin has added, and links. */
export default function SiteFooter() {
  const stats = useStats();
  const methods = stats?.payoutMethods ?? [];
  return (
    <footer className="mt-10 pb-6">
      {methods.length > 0 && (
        <div className="flex flex-wrap items-center justify-center gap-2.5 border-t border-white/10 pt-5" aria-label="Cash-out options">
          {methods.map((m) => {
            const b = badge(m);
            return (
              <span
                key={m}
                className="inline-flex items-center gap-1.5 rounded-md border border-black/10 px-2.5 py-1 text-[13px] font-bold shadow-[0_1px_2px_rgba(0,0,0,.4)]"
                style={{ background: `linear-gradient(to bottom, #ffffff, ${b.bg})`, color: b.color }}
              >
                <span className="flex h-4 w-4 items-center justify-center rounded-sm text-[11px] font-black" style={{ background: b.color, color: "#fff" }}>{b.icon}</span>
                {m}
              </span>
            );
          })}
        </div>
      )}
      {stats && (
        <div className="mt-5 flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-[13px] text-gray-500">
          <span>Total Paid: <b className="text-gray-800">{usd(stats.paidCents)}</b></span>
          <span className="hidden sm:inline">|</span>
          <span>Offers Completed: <b className="text-gray-800">{stats.offersDone.toLocaleString()}</b></span>
          <span className="hidden sm:inline">|</span>
          <span>Members: <b className="text-gray-800">{stats.members.toLocaleString()}</b></span>
        </div>
      )}
      <div className="mt-3 text-center text-[12px] text-gray-500">
        <div className="flex flex-wrap items-center justify-center gap-x-2 gap-y-1">
          <Link href="/#how" className="hover:text-white">How It Works</Link>|
          <Link href="/#rewards" className="hover:text-white">Rewards</Link>|
          <Link href="/#faq" className="hover:text-white">FAQ</Link>|
          <Link href="/signup" className="hover:text-white">Join Free</Link>
        </div>
        <p className="mt-2">&copy; {new Date().getFullYear()} FlyDollar. All rights reserved.</p>
      </div>
    </footer>
  );
}
