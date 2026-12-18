"use client";

import React from "react";
import { useRouter } from "next/navigation";
import Logo from "./Logo";
import BottomNav from "./BottomNav";
import TopNav from "./TopNav";
import { ArrowLeft } from "./Icons";
import PointsBadge from "./PointsBadge";
import { useAuth } from "./providers/AuthProvider";

type Props = {
  title?: string;
  subtitle?: string;
  backHref?: string;
  backLabel?: string;
  right?: React.ReactNode;
  admin?: boolean;
  children: React.ReactNode;
};

export default function AppShell({
  title,
  subtitle,
  backHref,
  backLabel,
  right,
  admin,
  children,
}: Props) {
  const router = useRouter();
  const { user, points, loading } = useAuth();

  // Route guard: signed-out → login; admins and users stay in their own area.
  React.useEffect(() => {
    if (loading) return;
    if (!user) router.replace("/");
    else if (admin && user.role !== "admin") router.replace("/home");
    else if (!admin && user.role === "admin") router.replace("/admin");
  }, [loading, user, admin, router]);

  if (loading || !user || (admin ? user.role !== "admin" : user.role === "admin")) {
    return <div className="min-h-screen bg-bg" />;
  }

  return (
    <div className="min-h-screen bg-bg pb-24 md:pb-10">
      <header className="sticky top-0 z-20 border-b border-gray-100 bg-bg/90 backdrop-blur">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-3">
          <div className="flex items-center gap-2">
            {backHref && (
              <button
                onClick={() => router.push(backHref)}
                className="rounded-full p-2 text-ink hover:bg-gray-100"
                aria-label="Back"
              >
                <ArrowLeft className="h-5 w-5" />
              </button>
            )}
            <Logo size="sm" />
          </div>
          <TopNav />
          <div>{right ?? (user.role === "user" && <PointsBadge points={points} />)}</div>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-4 pt-6 animate-fadeUp">
        {backLabel && (
          <button
            onClick={() => backHref && router.push(backHref)}
            className="mb-3 inline-flex items-center gap-1.5 text-sm font-medium text-brand-600 hover:underline"
          >
            <ArrowLeft className="h-4 w-4" /> {backLabel}
          </button>
        )}

        {(title || subtitle) && (
          <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
            <div>
              {title && (
                <h1 className="text-2xl font-bold tracking-tight text-ink">{title}</h1>
              )}
              {subtitle && <p className="mt-1 text-sm text-gray-500">{subtitle}</p>}
            </div>
          </div>
        )}

        {children}
      </main>

      <BottomNav />
    </div>
  );
}
