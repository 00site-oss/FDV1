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
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#021216]/80 p-4 text-left">
      <div ref={box} tabIndex={-1} role="dialog" aria-modal="true" aria-label={label} className="fd-scroll relative max-h-full w-full max-w-[480px] overflow-y-auto rounded-[10px] border border-line bg-pop p-5 outline-none md:p-6">
        {onClose && (
          <button type="button" onClick={onClose} aria-label="Close" className="absolute right-2.5 top-2.5 p-2.5 text-gray-600 hover:text-mint">
            <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M6 6l12 12M18 6L6 18" /></svg>
          </button>
        )}
        {children}
      </div>
    </div>
  );
}
