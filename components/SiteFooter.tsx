import React from "react";
import Logo from "./Logo";

export default function SiteFooter() {
  return (
    <footer className="mt-10 border-t border-black/30 bg-gradient-to-b from-crimson to-crimson-dark text-white/90">
      <div className="mx-auto flex max-w-[920px] flex-col items-center justify-between gap-4 px-4 py-6 text-center sm:flex-row sm:text-left">
        <Logo size="sm" className="drop-shadow-[0_0_2px_rgba(255,255,255,.5)]" />
        <p className="text-[13px] text-white/80">
          &copy; {new Date().getFullYear()} FlyDollar. All rights reserved.
        </p>
      </div>
    </footer>
  );
}
