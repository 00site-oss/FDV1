"use client";

import React from "react";
import Link from "next/link";
import { useStats, usd } from "./useStats";
import PayoutBadge from "./PayoutBadge";

/** Real stats, the cash-out options the admin has added, and links. */
export default function SiteFooter() {
  const stats = useStats();
  const methods = stats?.payoutMethods ?? [];
  return (
    <footer className="mt-10 pb-6">
      {methods.length > 0 && (
        <div className="flex flex-wrap items-center justify-center gap-3 border-t border-white/10 pt-6" aria-label="Cash-out options">
          {methods.map((m) => (
            <PayoutBadge key={m.name} name={m.name} logo={m.logo} />
          ))}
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
