"use client";

import React, { useEffect, useState } from "react";

/**
 * Homepage screen: the red @FLY mark on a darker copy of the wave background.
 * If you add an intro video at public/intro.mp4, it plays here instead (with normal video controls).
 */
export default function HeroArt() {
  const [video, setVideo] = useState(false);
  useEffect(() => {
    fetch("/intro.mp4", { method: "HEAD" }).then((r) => setVideo(r.ok && (r.headers.get("content-type") ?? "").includes("video"))).catch(() => {});
  }, []);

  if (video)
    return <video src="/intro.mp4" controls playsInline preload="metadata" poster="/bg.jpg" className="h-full w-full bg-black object-cover" />;

  return (
    <div className="relative flex h-full w-full items-center justify-center overflow-hidden bg-[#07050b]">
      <div className="absolute inset-0 bg-cover bg-center" style={{ backgroundImage: "url(/bg.jpg)", filter: "brightness(.5) saturate(1.15)" }} aria-hidden />
      <div className="absolute inset-0 bg-[linear-gradient(115deg,rgba(255,255,255,.07)_0%,rgba(255,255,255,0)_40%)]" aria-hidden />
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(0,0,0,0)_0%,rgba(0,0,0,.55)_100%)]" aria-hidden />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/logo-mark.png" alt="FlyDollar" className="relative w-[52%] max-w-[260px] drop-shadow-[0_0_24px_rgba(232,51,74,.5)]" draggable={false} />
    </div>
  );
}
