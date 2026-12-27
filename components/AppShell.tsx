"use client";

import React from "react";
import { useRouter } from "next/navigation";
import Shell from "./Shell";
import { ArrowLeft } from "./Icons";
import { useAuth } from "./providers/AuthProvider";

type Props = {
  title?: string;
  sub?: React.ReactNode; // one line under the title
  backHref?: string;
  backLabel?: string;
  onBack?: () => void; // just before going back
  admin?: boolean;
  side?: React.ReactNode; // admin menu down the left side
  children: React.ReactNode;
};

/** Frame for the pages of signed-in members and the admin. */
export default function AppShell({ title, sub, backHref, backLabel, onBack, admin, side, children }: Props) {
  const router = useRouter();
  const { user, loading } = useAuth();

  // Route guard: signed-out → homepage; admins and users stay in their own area.
  React.useEffect(() => {
    if (loading) return;
    if (!user) router.replace("/index.cgi");
    else if (admin && user.role !== "admin") router.replace("/home.cgi");
    else if (!admin && user.role === "admin") router.replace("/admin.cgi");
  }, [loading, user, admin, router]);

  if (loading || !user || (admin ? user.role !== "admin" : user.role === "admin")) return <div className="min-h-screen bg-bg" />;

  return (
    <Shell
      title={title} sub={sub} side={side}
      back={backLabel && (
        <button type="button" onClick={() => { onBack?.(); if (backHref) router.push(backHref); }} className="mb-2 inline-flex items-center gap-1.5 font-semibold text-navy-text hover:text-white">
          <ArrowLeft className="h-4 w-4" /> {backLabel}
        </button>
      )}
    >
      {children}
    </Shell>
  );
}
