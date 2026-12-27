import React from "react";
import { RANKS } from "@/lib/rank";

/** Where the checkpoints sit on the bar, in %. The end of the bar fills once the top rank is reached. */
const SPOTS = [20, 50, 80];

/** How much of the bar is filled: straight lines between the checkpoints. */
function fill(score: number) {
  if (score >= RANKS[2].at) return 100;
  let from = 0, left = 0;
  for (let i = 0; i < RANKS.length; i++) {
    if (score < RANKS[i].at) return left + ((score - from) / (RANKS[i].at - from)) * (SPOTS[i] - left);
    from = RANKS[i].at;
    left = SPOTS[i];
  }
  return 100;
}

/** Gems of Gold and Platinum: facets from light to dark. Grey until the rank is reached. */
const GEMS = [
  null,
  { on: ["#FFB35C", "#F0762B", "#B8431A", "#7A2A12"], off: ["#8E9AB8", "#707D9E", "#56638A", "#434F74"], parts: ["M4 4h16L4 20z", "M20 4v16H4z", "M8 8h8L8 16z", "M16 8v8H8z"] },
  { on: ["#C9F6FB", "#8FE3EE", "#4FB6CC", "#2C87A6"], off: ["#A9B3CB", "#8E9AB8", "#707D9E", "#56638A"], parts: ["M12 2.500 2.500 9.600 12 12.500z", "M12 2.500 21.500 9.600 12 12.500z", "M2.500 9.600 6.100 21H12V12.500z", "M21.500 9.600 17.900 21H12V12.500z"] },
];

/** The rank progress bar with a checkpoint for Silver, Gold and Platinum. */
export default function RankBar({ score }: { score: number }) {
  return (
    <div className="relative mb-[74px] mt-8">
      {/* the fill has a plain color under the gradient and no role="progressbar": without that it stayed empty in the owner's browser */}
      <span aria-hidden className="block h-3 overflow-hidden rounded-full bg-[#22304F]">
        <span className="block h-full rounded-full bg-[#F58A2E]" style={{ width: `${Math.round(fill(score) * 10) / 10}%`, backgroundImage: "linear-gradient(90deg, #FFAE34, #F2682A)" }} />
      </span>
      {RANKS.map((r, i) => {
        const done = score >= r.at;
        const gem = GEMS[i];
        return (
          <div key={r.name} className="absolute top-1/2" style={{ left: `${SPOTS[i]}%` }}>
            {gem ? (
              <span className={`absolute flex h-11 w-11 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border-4 ${done ? "border-white bg-[#FFE3C2]" : "border-[#2C3C62] bg-[#131F3C]"}`}>
                <svg viewBox="0 0 24 24" aria-hidden className="h-5 w-5">{gem.parts.map((d, j) => <path key={d} d={d} fill={(done ? gem.on : gem.off)[j]} />)}</svg>
              </span>
            ) : (
              <span className={`absolute h-[22px] w-[22px] -translate-x-1/2 -translate-y-1/2 rounded-full border-[5px] ${done ? "border-white bg-[#F58A2E]" : "border-[#4A5C88] bg-[#131F3C]"}`} />
            )}
            <span className="absolute top-[27px] -translate-x-1/2 whitespace-nowrap text-center leading-[1.25]">
              <b className="block font-head text-[15px] font-bold tabular-nums">{r.at}</b>
              <span className="text-[12px]" style={{ color: done ? r.color : "#8B9AC0" }}>{r.name}<span className="sr-only">{done ? ", reached" : ""}</span></span>
            </span>
          </div>
        );
      })}
    </div>
  );
}
