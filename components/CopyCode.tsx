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
    <span className="fd-field flex items-center gap-3 py-1 pl-3 pr-1">
      <code className="min-w-0 flex-1 select-all break-all font-mono text-[15px] font-bold text-ink">{code}</code>
      <button type="button" onClick={copy} aria-live="polite" className="fd-btn2 shrink-0 px-3 py-1 text-[13px]">{done ? "Copied" : "Copy"}</button>
    </span>
  );
}
