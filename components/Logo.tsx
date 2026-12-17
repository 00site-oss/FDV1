import React from "react";

export default function Logo({ size = "md" }: { size?: "sm" | "md" | "lg" }) {
  const cls =
    size === "sm"
      ? "text-lg"
      : size === "lg"
      ? "text-3xl"
      : "text-2xl";
  return (
    <div className="flex items-center gap-2 select-none">
      {/* Monogram */}
      <svg width="38" height="26" viewBox="0 0 46 30" fill="none" aria-hidden>
        <path
          d="M4 4h14a9 9 0 0 1 0 18H12v4H4V4Z"
          stroke="#5b46e8"
          strokeWidth="2.6"
          strokeLinejoin="round"
        />
        <path d="M4 13h12" stroke="#5b46e8" strokeWidth="2.6" />
        <path
          d="M24 4h14a9 9 0 0 1 0 18H32v4h-8V4Z"
          stroke="#c9a24a"
          strokeWidth="2.6"
          strokeLinejoin="round"
        />
        <path d="M24 13h12" stroke="#c9a24a" strokeWidth="2.6" />
      </svg>
      <span className={`${cls} font-semibold tracking-tight`}>
        <span className="text-[#5b46e8]">Fly</span>
        <span className="text-gold">Dollar</span>
      </span>
    </div>
  );
}
