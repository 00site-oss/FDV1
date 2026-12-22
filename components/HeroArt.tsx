import React from "react";

/** Homepage hero panel: the FlyDollar logo on a darker copy of the wave background. */
export default function HeroArt() {
  return (
    <div className="relative flex h-full w-full items-center justify-center overflow-hidden bg-[#07050b]">
      <div
        className="absolute inset-0 bg-cover bg-center"
        style={{ backgroundImage: "url(/bg.jpg)", filter: "brightness(.45) saturate(1.1)" }}
        aria-hidden
      />
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(0,0,0,0)_0%,rgba(0,0,0,.55)_100%)]" aria-hidden />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/logo-mark.png"
        alt="FlyDollar"
        className="relative w-[52%] max-w-[260px] drop-shadow-[0_0_24px_rgba(232,51,74,.45)]"
        draggable={false}
      />
    </div>
  );
}
