"use client";

import React, { useState } from "react";

/** A claim code with a copy button. */
export default function CopyCode({ code }: { code: string }) {
  const [done, setDone] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setDone(true);
      setTimeout(() => setDone(false), 2000);
    } catch { /* they can still select it */ }
  };
  return (
    <span className="flex items-center gap-3 rounded-[8px] border border-line bg-bg/50 py-1.5 pl-3 pr-1.5">
      <code className="min-w-0 flex-1 select-all break-all font-mono text-[15px] font-bold text-ink">{code}</code>
      <button type="button" onClick={copy} aria-live="polite" className="shrink-0 rounded-[6px] px-3 py-1.5 text-[13px] font-semibold text-gold hover:bg-panel-on">{done ? "Copied" : "Copy"}</button>
    </span>
  );
}
