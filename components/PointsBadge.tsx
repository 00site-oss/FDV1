import React from "react";
import Link from "next/link";

/** The user's points balance as a small banknote; links to Cash out. */
export default function PointsBadge({ points }: { points: number }) {
  return (
    <Link
      href="/wallet"
      title="Your points"
      className="whitespace-nowrap bg-mint-note px-3 py-1.5 text-[16px] font-bold text-mint-ink transition-colors hover:bg-white"
    >
      {Math.floor(points).toLocaleString()} <span className="font-medium">pts</span>
    </Link>
  );
}
