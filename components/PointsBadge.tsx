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
      className="inline-flex items-center gap-2 rounded-xl border border-gray-200 bg-surface px-3.5 py-2 shadow-card"
    >
      <Coin className="h-5 w-5" />
      <span className="text-sm font-semibold text-ink">{fmtPts(points)} score</span>
    </Link>
  );
}
