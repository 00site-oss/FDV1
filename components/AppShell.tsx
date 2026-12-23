"use client";

import React from "react";
import { useRouter } from "next/navigation";
import SiteShell from "./SiteShell";
import { ArrowLeft } from "./Icons";
import { useAuth } from "./providers/AuthProvider";

type Props = {
  title?: string;
  subtitle?: string;
  backHref?: string;
  backLabel?: string;
  right?: React.ReactNode;
  admin?: boolean;
  anyRole?: boolean; // page open to users and admins (chat)
  children: React.ReactNode;
};

export default function AppShell({
  title,
  subtitle,
  backHref,
  backLabel,
  right,
  admin,
  anyRole,
  children,
}: Props) {
  const router = useRouter();
  const { user, loading } = useAuth();

  // Route guard: signed-out → login; admins and users stay in their own area.
  React.useEffect(() => {
    if (loading) return;
    if (!user) router.replace("/");
    else if (anyRole) return;
    else if (admin && user.role !== "admin") router.replace("/home");
    else if (!admin && user.role === "admin") router.replace("/admin");
  }, [loading, user, admin, anyRole, router]);

  if (loading || !user || (!anyRole && (admin ? user.role !== "admin" : user.role === "admin"))) {
    return <div className="min-h-screen bg-bg" />;
  }

  return (
    <SiteShell>
      {backLabel && (
        <button
          onClick={() => backHref && router.push(backHref)}
          className="mb-4 inline-flex items-center gap-2 text-[17px] font-medium text-brand-400 hover:underline"
        >
          <ArrowLeft className="h-4 w-4" /> {backLabel}
        </button>
      )}

      {(title || subtitle) && (
        <div className="mb-8 flex flex-wrap items-start justify-between gap-3">
          <div className="flex items-start gap-2">
            {backHref && !backLabel && (
              <button
                onClick={() => router.push(backHref)}
                className="rounded-full p-1.5 text-ink hover:bg-gray-100"
                aria-label="Back"
              >
                <ArrowLeft className="h-5 w-5" />
              </button>
            )}
            <div>
              {title && <h1 className="text-[clamp(40px,6vw,76px)] font-extrabold leading-[0.95] tracking-[-0.045em]">{title}</h1>}
              {subtitle && <p className="mt-3 max-w-[60ch] text-[18px] text-gray-700">{subtitle}</p>}
            </div>
          </div>
          {right}
        </div>
      )}
      {!title && !subtitle && backHref && !backLabel && (
        <button
          onClick={() => router.push(backHref)}
          className="mb-3 rounded-full p-1.5 text-ink hover:bg-gray-100"
          aria-label="Back"
        >
          <ArrowLeft className="h-5 w-5" />
        </button>
      )}

      <div className="animate-fadeUp">{children}</div>
    </SiteShell>
  );
}
