import React from "react";

/** Piecewise track: 0→55 fills to the 1st node, then 55→75, 75→85, 85→100. */
const NODE_POS = [18, 50, 82]; // adjusted for better visual balance & room at ends

export function gaugePercent(v: number, tiers: number[]) {
  const stops = [0, ...tiers, 100];
  const pos = [0, ...NODE_POS, 100];
  const x = Math.max(0, Math.min(100, v));
  for (let i = 1; i < stops.length; i++) {
    if (x <= stops[i]) {
      const t = (x - stops[i - 1]) / (stops[i] - stops[i - 1]);
      return pos[i - 1] + t * (pos[i] - pos[i - 1]);
    }
  }
  return 100;
}

const Shape = ({ i, on }: { i: number; on: boolean }) => {
  const f = on ? "#d4af61" : "#6b5559";
  const f2 = on ? "#a8822f" : "#4f3d41";
  return (
    <svg viewBox="0 0 32 32" className="h-7 w-7" aria-hidden>
      {i === 0 && (
        <>
          <path d="M16 4 28 27H4L16 4Z" fill={f} />
          <path d="M16 4 28 27H16V4Z" fill={f2} />
        </>
      )}
      {i === 1 && (
        <>
          <rect x="5" y="5" width="22" height="22" rx="2" fill={f} />
          <path d="M5 5 27 27M27 5 5 27" stroke={f2} strokeWidth="2" />
        </>
      )}
      {i === 2 && (
        <>
          <path d="M16 3.5 28 12.5 23.4 27H8.6L4 12.5 16 3.5Z" fill={f} />
          <path
            d="M16 3.5v13M16 16.5 4 12.5M16 16.5l7.4 10.5M16 16.5 8.6 27M16 16.5l12-4"
            stroke={f2}
            strokeWidth="1.5"
          />
        </>
      )}
    </svg>
  );
};

export default function RatingGauge({
  overall,
  tiers,
}: {
  overall: number;
  tiers: number[];
}) {
  // Ensure the fill at least reaches the center of any reached node
  // and extends a little past the last node when at/above the final tier
  let fill = gaugePercent(overall, tiers);
  const lastTier = tiers[tiers.length - 1] ?? 100;
  if (overall >= lastTier) {
    // Make the bar clearly cover the last marker
    fill = Math.max(fill, NODE_POS[NODE_POS.length - 1] + 4);
  }

  return (
    <div className="px-2 pb-1 pt-2">
      <div className="relative mx-1 h-12">
        {/* Track */}
        <div className="absolute inset-x-0 top-1/2 h-3 -translate-y-1/2 rounded-full bg-white/10" />

        {/* Fill */}
        <div
          className="absolute left-0 top-1/2 h-3 -translate-y-1/2 rounded-full bg-gradient-to-r from-[#b8923f] to-[#f0d58a] transition-all duration-700"
          style={{ width: `${Math.min(fill, 100)}%` }}
        />

        {/* Nodes */}
        {tiers.map((t, i) => {
          const on = overall >= t;
          return (
            <div
              key={t}
              className={`absolute top-1/2 z-10 flex h-12 w-12 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border-4 border-bg ${
                on ? "bg-gold/25" : "bg-surface"
              }`}
              style={{ left: `${NODE_POS[i]}%` }}
            >
              <Shape i={i} on={on} />
            </div>
          );
        })}
      </div>

      {/* Labels */}
      <div className="relative mx-1 mt-1 h-6 text-sm font-medium text-gray-500">
        {tiers.map((t, i) => (
          <span
            key={t}
            className="absolute -translate-x-1/2"
            style={{ left: `${NODE_POS[i]}%` }}
          >
            {t}
          </span>
        ))}
      </div>
    </div>
  );
}
