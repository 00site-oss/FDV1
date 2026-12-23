"use client";

import React from "react";
import Link from "next/link";
import { useAuth } from "./providers/AuthProvider";

const LINKS = [
  { href: "/#how", label: "How it works" },
  { href: "/#rewards", label: "Rewards" },
  { href: "/#faq", label: "FAQ" },
];

/** Same footer on every page. The links go to homepage sections, which members are sent past, so only guests see them. */
export default function SiteFooter() {
  const { user } = useAuth();
  return (
    <footer className="border-t border-line">
      <div className="mx-auto flex max-w-[1280px] flex-wrap items-center justify-between gap-x-8 gap-y-2 px-5 py-6 text-[16px] text-gray-700 sm:px-6">
        <p>&copy; {new Date().getFullYear()} FlyDollar. All rights reserved.</p>
        {!user && <div className="flex flex-wrap gap-x-6">
          {LINKS.map((l) => (
            <Link key={l.href} href={l.href} className="py-2 hover:text-mint">{l.label}</Link>
          ))}
        </div>}
      </div>
    </footer>
  );
}
