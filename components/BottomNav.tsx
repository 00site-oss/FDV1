"use client";

import React from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { LogoutIcon } from "./Icons";
import { useAuth } from "./providers/AuthProvider";
import { ADMIN_NAV, USER_NAV } from "./nav";

export default function BottomNav() {
  const pathname = usePathname();
  const router = useRouter();
  const { user, logout } = useAuth();
  const items = user?.role === "admin" ? ADMIN_NAV : USER_NAV;

  return (
    <nav className="fixed inset-x-0 bottom-0 z-30 border-t border-gray-100 bg-bg/95 backdrop-blur md:hidden">
      <div className="mx-auto flex max-w-5xl items-center justify-around px-2 py-2">
        {items.map(({ href, label, Icon }) => {
          const active = pathname === href || pathname.startsWith(href + "/");
          return (
            <Link
              key={href}
              href={href}
              className={`flex flex-1 flex-col items-center gap-1 rounded-xl py-2 text-xs font-medium transition ${
                active ? "bg-brand-50 text-brand-700" : "text-gray-500 hover:text-brand-600"
              }`}
            >
              <Icon className="h-5 w-5" />
              {label}
            </Link>
          );
        })}
        <button
          onClick={async () => {
            await logout();
            router.push("/");
          }}
          className="flex flex-1 flex-col items-center gap-1 rounded-xl py-2 text-xs font-medium text-gray-500 transition hover:text-brand-600"
        >
          <LogoutIcon className="h-5 w-5" />
          Log Out
        </button>
      </div>
      <div className="h-[env(safe-area-inset-bottom)]" />
    </nav>
  );
}
