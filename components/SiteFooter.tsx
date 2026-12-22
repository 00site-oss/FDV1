"use client";

import React from "react";
import Link from "next/link";
import { useStats, usd } from "./useStats";

/** Real stats strip + links, like a classic site footer. */
export default function SiteFooter() {
  const stats = useStats();
  return (
    <footer className="mt-10 border-t border-[#d3deec] bg-gradient-to-b from-[#eef3f9] to-[#e3ebf5]">
      {stats && (
        <div className="mx-4 flex flex-wrap items-center justify-center gap-x-4 gap-y-1 border-b border-[#d3deec] py-4 text-[14px] text-gray-700 sm:mx-7 sm:text-[15px]">
          <span>Total Paid: <b className="text-ink">{usd(stats.paidCents)}</b></span>
          <span className="hidden text-gray-300 sm:inline">|</span>
          <span>Offers Completed: <b className="text-ink">{stats.offersDone.toLocaleString()}</b></span>
          <span className="hidden text-gray-300 sm:inline">|</span>
          <span>Members: <b className="text-ink">{stats.members.toLocaleString()}</b></span>
        </div>
      )}
      <div className="px-4 py-5 text-center text-[13px] text-gray-600">
        <div className="flex flex-wrap items-center justify-center gap-x-2 gap-y-1">
          <Link href="/#how" className="hover:underline">How It Works</Link>|
          <Link href="/#rewards" className="hover:underline">Rewards</Link>|
          <Link href="/#faq" className="hover:underline">FAQ</Link>|
          <Link href="/signup" className="hover:underline">Join Free</Link>
        </div>
        <p className="mt-2 text-gray-500">&copy; {new Date().getFullYear()} FlyDollar. All rights reserved.</p>
      </div>
    </footer>
  );
}
