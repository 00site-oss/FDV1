"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useAuth } from "./providers/AuthProvider";

type Item = { href: string; label: string; icon: React.ReactNode };

const I = (d: React.ReactNode) => (
  <svg viewBox="0 0 24 24" className="h-[22px] w-[22px]" fill="none" stroke="currentColor" strokeWidth={1.9} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
    {d}
  </svg>
);
const icons = {
  home: I(<path d="M3 11l9-7 9 7v9a1 1 0 01-1 1h-5v-6H9v6H4a1 1 0 01-1-1z" />),
  how: I(<><circle cx="12" cy="12" r="9" /><path d="M12 8v.01M11 12h1v4h1" /></>),
  surveys: I(<><rect x="5" y="4" width="14" height="17" rx="2" /><path d="M9 4V3h6v1M9 10h6M9 14h6M9 18h3" /></>),
  offers: I(<><rect x="3" y="9" width="18" height="12" rx="1.5" /><path d="M3 13h18M12 9v12M12 9c-2-4-6-4-6-1.5S10 9 12 9zm0 0c2-4 6-4 6-1.5S14 9 12 9z" /></>),
  faq: I(<><circle cx="12" cy="12" r="9" /><path d="M9.5 9.5a2.5 2.5 0 114 2c-1 .7-1.5 1.2-1.5 2.5M12 17v.01" /></>),
  earn: I(<><circle cx="9" cy="9" r="5" /><path d="M14.5 5.5A5 5 0 1118.5 14.5M9 7v4M7.5 8.5h3" /></>),
  cash: I(<><rect x="3" y="6" width="18" height="13" rx="2" /><path d="M16 12.5h2M3 10h18" /></>),
  chat: I(<path d="M4 5h16v11H9l-5 4z" />),
  profile: I(<><circle cx="12" cy="8" r="4" /><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6" /></>),
  admin: I(<path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z" />),
};

const GUEST: Item[] = [
  { href: "/", label: "Home", icon: icons.home },
  { href: "/#how", label: "How It Works", icon: icons.how },
  { href: "/signup?to=surveys", label: "Surveys", icon: icons.surveys },
  { href: "/signup?to=offers", label: "Offers", icon: icons.offers },
  { href: "/#faq", label: "FAQ", icon: icons.faq },
];
const USER: Item[] = [
  { href: "/home", label: "Earn", icon: icons.earn },
  { href: "/wallet", label: "Cash Out", icon: icons.cash },
  { href: "/chat", label: "Chat", icon: icons.chat },
  { href: "/profile", label: "Profile", icon: icons.profile },
];
const ADMIN: Item[] = [
  { href: "/admin", label: "Admin", icon: icons.admin },
  { href: "/chat", label: "Chat", icon: icons.chat },
];

/** Phone-only menu fixed to the bottom of the screen (the top menu bar is hidden on phones). */
export default function BottomNav() {
  const pathname = usePathname();
  const { user, loading } = useAuth();
  if (loading) return null;
  const items = !user ? GUEST : user.role === "admin" ? ADMIN : USER;

  return (
    <nav
      aria-label="Main"
      className="fd-navbar fixed inset-x-0 bottom-0 z-40 border-t border-[#8a55d0]/50 shadow-[0_-4px_18px_rgba(0,0,0,.5)] sm:hidden"
      style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
    >
      <div className="flex">
        {items.map((it) => {
          const path = it.href.split("?")[0];
          const active =
            it.href === "/" ? pathname === "/" : !it.href.includes("#") && !it.href.includes("?") &&
              (pathname === path || pathname.startsWith(path + "/") || (path === "/home" && pathname.startsWith("/earn/")));
          return (
            <Link
              key={it.href}
              href={it.href}
              className={`flex min-w-0 flex-1 flex-col items-center gap-0.5 px-1 pb-1.5 pt-2 text-[10.5px] font-semibold transition ${
                active ? "fd-tab-on text-white" : "text-white/75 active:bg-white/10"
              }`}
            >
              {it.icon}
              <span className="w-full truncate text-center">{it.label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
