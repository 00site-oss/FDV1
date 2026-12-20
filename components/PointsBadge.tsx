import React from "react";
import Link from "next/link";
import { Coin } from "./Icons";
import { fmtPts } from "@/lib/format";

/** Shows the user's Overall Score (main balance); links to the Wallet. */
export default function PointsBadge({ points }: { points: number }) {
  return (
    <Link
      href="/wallet"
      title="Overall Score"
      className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg border border-gray-200 bg-surface px-2.5 py-1.5 shadow-card sm:gap-2 sm:px-3.5 sm:py-2"
    >
      <Coin className="h-4 w-4 sm:h-5 sm:w-5" />
      <span className="text-[13px] font-semibold text-ink sm:text-sm">{fmtPts(points)} <span className="hidden min-[400px]:inline">score</span></span>
    </Link>
  );
}
