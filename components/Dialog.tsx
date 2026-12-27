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
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#040C19]/80 p-4 text-left">
      <div ref={box} tabIndex={-1} role="dialog" aria-modal="true" aria-label={label} className="gl-win flex max-h-full w-full max-w-[460px] flex-col outline-none">
        <WindowBar title={label} onClose={onClose} />
        <div className="fd-scroll min-h-0 overflow-y-auto p-4 md:p-5">{children}</div>
      </div>
    </div>
  );
}

/** Title bar of a window, with a square close button. */
export function WindowBar({ title, onClose }: { title: string; onClose?: () => void }) {
  return (
    <div className="gl-title flex shrink-0 items-stretch justify-between">
      <span className="gl-head px-3 py-1.5 font-head text-[16px] leading-snug">{title}</span>
      {onClose && (
        <button type="button" onClick={onClose} aria-label="Close" className="gl-tool flex w-10 items-center justify-center">
          <svg viewBox="0 0 24 24" aria-hidden className="h-[18px] w-[18px]" fill="none" stroke="currentColor" strokeWidth="2.6"><path d="M6 6l12 12M18 6L6 18" /></svg>
        </button>
      )}
    </div>
  );
}
