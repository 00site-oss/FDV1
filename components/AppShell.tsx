"use client";

import React from "react";
import { useRouter } from "next/navigation";
import PageTitle from "./PageTitle";
import Shell from "./Shell";
import { ArrowLeft } from "./Icons";
import { useAuth } from "./providers/AuthProvider";

type Props = {
  title?: string;
  backHref?: string;
  backLabel?: string;
  onBack?: () => void; // just before going back
  admin?: boolean;
  bare?: boolean; // only the sign-in check: the page brings its own frame (the Earn page)
  children: React.ReactNode;
};

export default function AppShell({
  title,
  backHref,
  backLabel,
  onBack,
  admin,
  bare,
  children,
}: Props) {
  const router = useRouter();
  const { user, loading } = useAuth();

  // Route guard: signed-out → login; admins and users stay in their own area.
  React.useEffect(() => {
    if (loading) return;
    if (!user) router.replace("/index.cgi");
    else if (admin && user.role !== "admin") router.replace("/home.cgi");
    else if (!admin && user.role === "admin") router.replace("/admin.cgi");
  }, [loading, user, admin, router]);

  if (loading || !user || (admin ? user.role !== "admin" : user.role === "admin")) {
    return <div className="fd-backdrop" />;
  }

  if (bare) return <>{children}</>;

  return (
    <Shell>
      {backLabel && (
        <button
          onClick={() => { onBack?.(); if (backHref) router.push(backHref); }}
          className="mb-3 inline-flex items-center gap-1.5 font-medium text-brand-400 hover:underline"
        >
          <ArrowLeft className="h-4 w-4" /> {backLabel}
        </button>
      )}

      {title && <PageTitle>{title}</PageTitle>}

      <div className="animate-fadeUp">{children}</div>
    </Shell>
  );
}
