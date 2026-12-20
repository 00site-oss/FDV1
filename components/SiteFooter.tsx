import React from "react";
import Logo from "./Logo";

export default function SiteFooter() {
  return (
    <footer className="relative z-10 mt-14 border-t border-white/[0.06] bg-black/30">
      <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-3 px-4 py-6 text-center sm:flex-row sm:text-left">
        <Logo size="sm" className="opacity-90" />
        <p className="text-xs text-white/40">&copy; {new Date().getFullYear()} FlyDollar. All rights reserved.</p>
      </div>
    </footer>
  );
}
