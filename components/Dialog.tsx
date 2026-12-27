"use client";

import React, { useEffect, useRef } from "react";

/** Window over the page. It doesn't close by accident: only with the X (when there is one) or its own buttons. */
export default function Dialog({ label, onClose, children }: { label: string; onClose?: () => void; children: React.ReactNode }) {
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    box.current?.focus();
    const before = document.body.style.overflow;
    document.body.style.overflow = "hidden"; // the page behind stays put
    return () => { document.body.style.overflow = before; };
  }, []);
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0C1632]/70 p-4 text-left">
      <div ref={box} tabIndex={-1} role="dialog" aria-modal="true" aria-label={label} className="fd-win flex max-h-full w-full max-w-[460px] flex-col text-ink outline-none">
        <WindowBar title={label} onClose={onClose} />
        <div className="min-h-0 overflow-y-auto px-5 pb-5 pt-4 md:px-6 md:pb-6">{children}</div>
      </div>
    </div>
  );
}

/** Top of a window: its name and a close button. */
export function WindowBar({ title, onClose }: { title: string; onClose?: () => void }) {
  return (
    <div className="flex min-h-[52px] shrink-0 items-center justify-between border-b border-line pl-5 pr-2 md:pl-6">
      <span className="font-bold text-gray-700">{title}</span>
      {onClose && (
        <button type="button" onClick={onClose} aria-label="Close" className="flex h-10 w-10 items-center justify-center rounded-lg text-gray-600 hover:bg-gray-100 hover:text-ink">
          <svg viewBox="0 0 24 24" aria-hidden className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round"><path d="M6 6l12 12M18 6L6 18" /></svg>
        </button>
      )}
    </div>
  );
}
