"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { openSupport } from "./chat/dock";
import { LegalLinks } from "./Legal";
import NavIcon from "./NavIcon";
import { isActive, type NavItem } from "./nav";
import { useAuth } from "./providers/AuthProvider";
import { usePath } from "./usePath";

/** Phone-only menu button (three lines) at the top right, with every page in it. */
export default function MobileMenu({ items }: { items: NavItem[] }) {
  const pathname = usePath();
  const { user } = useAuth();
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => setOpen(false), [pathname]);
  useEffect(() => {
    if (!open) return;
    const away = (e: MouseEvent) => !box.current?.contains(e.target as Node) && setOpen(false);
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", away);
    document.addEventListener("keydown", esc);
    return () => { document.removeEventListener("mousedown", away); document.removeEventListener("keydown", esc); };
  }, [open]);
  const row = "flex min-h-[44px] w-full items-center gap-3 px-4 text-left text-[15px] font-semibold hover:bg-panel-on";
  return (
    <div ref={box} className="md:hidden">
      <button type="button" onClick={() => setOpen(!open)} aria-expanded={open} aria-label="Menu" className="-mr-2 flex h-11 w-11 items-center justify-center text-[#4C7DFF]">
        <svg viewBox="0 0 24 24" aria-hidden className="h-[30px] w-[30px]" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round"><path d={open ? "M6 6l12 12M18 6L6 18" : "M3 5.500h18M3 12h18M3 18.500h18"} /></svg>
      </button>
      {open && (
        <nav aria-label="All pages" onClick={() => setOpen(false)} className="absolute right-0 top-[52px] z-40 w-[240px] overflow-hidden rounded-[10px] border border-seam bg-pop py-1 shadow-[0_12px_28px_rgba(0,0,0,.5)]">
          {items.map((n) => {
            const on = isActive(n.href, pathname);
            return <Link key={n.href} href={n.href} aria-current={on ? "page" : undefined} className={`${row} ${on ? "text-gold" : ""}`}><NavIcon name={n.icon} className="h-5 w-5" />{n.label}</Link>;
          })}
          {user?.role === "user" && <button type="button" onClick={openSupport} className={row}><NavIcon name="chat" className="h-5 w-5" />Support</button>}
          <div className="mt-1 flex flex-wrap gap-x-4 border-t border-line px-4 pt-1 text-[13px] text-gray-600">
            <Link href="/authenticity.cgi" className="py-2">Authenticity</Link><LegalLinks className="py-2" />
          </div>
        </nav>
      )}
    </div>
  );
}
