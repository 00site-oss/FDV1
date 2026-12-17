"use client";

import React from "react";
import { useRouter } from "next/navigation";
import Logo from "./Logo";
import BottomNav from "./BottomNav";
import { ArrowLeft } from "./Icons";

type Props = {
  title?: string;
  subtitle?: string;
  backHref?: string;
  backLabel?: string;
  right?: React.ReactNode;
  children: React.ReactNode;
};

export default function AppShell({
  title,
  subtitle,
  backHref,
  backLabel,
  right,
  children,
}: Props) {
  const router = useRouter();

  return (
    <div className="min-h-screen bg-[#f7f6fc] pb-24">
      <header className="sticky top-0 z-20 border-b border-gray-100 bg-white/85 backdrop-blur">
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
          {right && <div>{right}</div>}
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
            {right && <div className="hidden sm:block">{right}</div>}
          </div>
        )}

        {children}
      </main>

      <BottomNav />
    </div>
  );
}
