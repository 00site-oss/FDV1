"use client";

import React from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useRewards } from "./providers/RewardsProvider";

const items = [
  { href: "/offers", label: "Home" },
  { href: "/surveys", label: "Earn" },
  { href: "/wallet", label: "Wallet" },
];

/* Desktop navigation (md and up). Phones use BottomNav. */
export default function TopNav() {
  const pathname = usePathname();
  const router = useRouter();
  const { logout } = useRewards();

  return (
    <nav className="hidden items-center gap-1 md:flex">
      {items.map(({ href, label }) => {
        const active =
          pathname === href || (href === "/wallet" && pathname === "/rewards");
        return (
          <Link
            key={href}
            href={href}
            className={`rounded-full px-4 py-2 text-sm font-medium transition ${
              active
                ? "bg-brand-50 text-brand-700"
                : "text-gray-500 hover:text-brand-600"
            }`}
          >
            {label}
          </Link>
        );
      })}
      <button
        onClick={() => {
          logout();
          router.push("/");
        }}
        className="rounded-full px-4 py-2 text-sm font-medium text-gray-500 transition hover:text-brand-600"
      >
        Log Out
      </button>
    </nav>
  );
}
