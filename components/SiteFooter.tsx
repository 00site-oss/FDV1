"use client";

import React from "react";
import Link from "next/link";
import { useStats, usd } from "./useStats";

/** Styling for well-known cash-out options; anything else gets a neutral badge. */
function badge(name: string) {
  const n = name.toLowerCase();
  if (n.includes("paypal")) return { icon: "P", color: "#2f7ddc", bg: "" };
  if (n.includes("payza")) return { icon: "P", color: "#3aa54b", bg: "" };
  if (n.includes("bitcoin") || n.includes("btc")) return { icon: "₿", color: "#f08c12", bg: "" };
  if (n.includes("crypto") || n.includes("usdt") || n.includes("eth")) return { icon: "◆", color: "#7a5ce0", bg: "" };
  if (n.includes("amazon")) return { icon: "a", color: "#d98b1a", bg: "" };
  if (n.includes("gift")) return { icon: "🎁", color: "#c8333c", bg: "" };
  return { icon: "$", color: "#1a9aa1", bg: "" };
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
                className="fd-glass inline-flex items-center gap-1.5 rounded-md border border-white/15 px-2.5 py-1 text-[13px] font-bold text-ink"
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
