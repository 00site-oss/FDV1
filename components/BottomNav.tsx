"use client";

import React from "react";
import { useAuth } from "./providers/AuthProvider";
import NavTabs from "./NavTabs";
import { ADMIN_NAV, GUEST_NAV, userNav } from "./nav";

// Phones show at most 5 items, so "Rewards" and "Authenticity" (in the footer) are left out here and labels stay short.
const GUEST = GUEST_NAV.filter((i) => i.icon !== "rewards" && i.icon !== "admin").map((i) => (i.icon === "how" ? { ...i, label: "How" } : i));

/** Phone-only menu fixed to the bottom of the screen (the menu in the header is hidden on phones). */
export default function BottomNav() {
  const { user, loading, gameOpen } = useAuth();
  if (loading) return null;
  return (
    <nav aria-label="Main" className="fixed inset-x-0 bottom-0 z-40 gl-bar md:hidden" style={{ paddingBottom: "env(safe-area-inset-bottom)" }}>
      <div className="flex"><NavTabs phone items={!user ? GUEST : user.role === "admin" ? ADMIN_NAV : userNav(gameOpen)} /></div>
    </nav>
  );
}
