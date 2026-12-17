"use client";

import React from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { HomeIcon, EarnIcon, WalletIcon, LogoutIcon } from "./Icons";
import { useRewards } from "./providers/RewardsProvider";

const items = [
  { href: "/offers", label: "Home", Icon: HomeIcon },
  { href: "/surveys", label: "Earn", Icon: EarnIcon },
  { href: "/wallet", label: "Wallet", Icon: WalletIcon },
];

export default function BottomNav() {
  const pathname = usePathname();
  const router = useRouter();
  const { logout } = useRewards();

  return (
    <nav className="fixed inset-x-0 bottom-0 z-30 md:hidden border-t border-gray-100 bg-bg/95 backdrop-blur">
      <div className="mx-auto flex max-w-5xl items-center justify-around px-2 py-2">
        {items.map(({ href, label, Icon }) => {
          const active =
            pathname === href ||
            (href === "/offers" && pathname === "/offers") ||
            (href === "/surveys" && pathname === "/surveys") ||
            (href === "/wallet" && (pathname === "/wallet" || pathname === "/rewards"));
          return (
            <Link
              key={href}
              href={href}
              className={`flex flex-1 flex-col items-center gap-1 rounded-xl py-2 text-xs font-medium transition ${
                active
                  ? "bg-brand-50 text-brand-700"
                  : "text-gray-500 hover:text-brand-600"
              }`}
            >
              <Icon className="h-5 w-5" />
              {label}
            </Link>
          );
        })}

        <button
          onClick={() => {
            logout();
            router.push("/");
          }}
          className="flex flex-1 flex-col items-center gap-1 rounded-xl py-2 text-xs font-medium text-gray-500 transition hover:text-brand-600"
        >
          <LogoutIcon className="h-5 w-5" />
          Log Out
        </button>
      </div>
      {/* safe-area spacer for iOS */}
      <div className="h-[env(safe-area-inset-bottom)]" />
    </nav>
  );
}
