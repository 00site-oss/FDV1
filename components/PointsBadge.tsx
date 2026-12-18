import React from "react";
import { Coin } from "./Icons";
import { fmtPts } from "@/lib/format";

export default function PointsBadge({ points }: { points: number }) {
  return (
    <div className="inline-flex items-center gap-2 rounded-xl border border-gray-200 bg-surface px-3.5 py-2 shadow-card">
      <Coin className="h-5 w-5" />
      <span className="text-sm font-semibold text-ink">{fmtPts(points)} pts</span>
    </div>
  );
}
