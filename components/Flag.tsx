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

/** The first few flags of a list, "+4" for the rest. */
export function Flags({ codes, max = 4 }: { codes: string[]; max?: number }) {
  if (!codes.length) return null;
  return (
    <span className="inline-flex items-center gap-1" title={codes.map(countryName).join(", ")}>
      {codes.slice(0, max).map((c) => <Flag key={c} code={c} />)}
      {codes.length > max && <span className="text-[12px] text-gray-600">+{codes.length - max}</span>}
    </span>
  );
}
