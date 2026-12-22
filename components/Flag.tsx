"use client";

import React from "react";

let names: Intl.DisplayNames | null = null;
export function countryName(code: string): string {
  if (!code) return "";
  try {
    names ??= new Intl.DisplayNames(["en"], { type: "region" });
    return names.of(code.toUpperCase()) ?? code.toUpperCase();
  } catch {
    return code.toUpperCase();
  }
}

/** Country flag (SVG, so it looks the same on Windows, Mac, Android and iPhone). */
export default function Flag({ code, className = "h-3 w-[18px]" }: { code?: string | null; className?: string }) {
  if (!code) return null;
  const name = countryName(code);
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={`/flags/${code}.svg`}
      alt={name}
      title={name}
      loading="lazy"
      className={`inline-block shrink-0 rounded-[2px] object-cover shadow-[0_0_0_1px_rgba(255,255,255,.12)] ${className}`}
    />
  );
}
