"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import Logo from "./Logo";
import PointsBadge from "./PointsBadge";
import { useAuth } from "./providers/AuthProvider";
import { ADMIN_NAV, GUEST_NAV, USER_NAV } from "./nav";
import { api } from "@/lib/client";

const loginInput =
  "h-8 w-full rounded-md border border-white/10 bg-white/[0.06] px-2.5 text-[13px] text-white outline-none placeholder:text-white/35 focus:border-rose-400/60 sm:w-[136px]";

function LoginBox() {
  const router = useRouter();
  const { refresh } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (!email || !password) return setError("Enter your email and password.");
    setBusy(true);
    try {
      const r = await api<{ role: string }>("/api/auth/login", { body: { email, password } });
      await refresh();
      router.replace(r.role === "admin" ? "/admin" : "/home");
    } catch (err) {
      setError((err as Error).message);
      setBusy(false);
    }
  };

  return (
    <form onSubmit={submit} className="w-full sm:w-auto">
      <p className="text-xs text-white/55">Member Login</p>
      <div className="mt-1.5 flex flex-wrap items-center gap-2 sm:flex-nowrap">
        <input
          type="email"
          aria-label="Email"
          autoComplete="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="Email"
          className={loginInput}
        />
        <input
          type="password"
          aria-label="Password"
          autoComplete="current-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="Password"
          className={loginInput}
        />
        <button
          type="submit"
          disabled={busy}
          className="h-8 rounded-md border border-white/10 bg-white/[0.08] px-3.5 text-[13px] font-semibold text-white transition hover:bg-white/15 disabled:opacity-60"
        >
          {busy ? "…" : "Login"}
        </button>
        <Link href="/signup" className="h-8 rounded-md bg-[#e8334a] px-3.5 text-[13px] font-semibold leading-8 text-white shadow-[0_0_18px_rgba(232,51,74,.45)] transition hover:bg-[#f0445a]">
          Register
        </Link>
      </div>
      {error && <p className="mt-1.5 text-[12px] font-medium text-rose-300">{error}</p>}
    </form>
  );
}

export default function SiteHeader() {
  const pathname = usePathname();
  const router = useRouter();
  const { user, points, loading, logout } = useAuth();
  const items = !user ? GUEST_NAV : user.role === "admin" ? ADMIN_NAV : USER_NAV;

  return (
    <header className="sticky top-0 z-30 border-b border-white/[0.06] bg-[#0b0d14]/85 backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-2.5 sm:py-3">
        <div className="flex items-center gap-4">
          <Link href={user ? (user.role === "admin" ? "/admin" : "/home") : "/"} aria-label="FlyDollar home">
            <Logo size="sm" className="drop-shadow-[0_0_10px_rgba(232,51,74,.35)] sm:hidden" />
            <Logo size="md" className="hidden drop-shadow-[0_0_10px_rgba(232,51,74,.35)] sm:block" />
          </Link>
          <p className="hidden text-xs text-white/45 lg:block">
            {user?.role === "admin" ? "Admin panel" : "Earn Rewards for Everyday Tasks"}
          </p>
        </div>

        <div>
          {loading ? null : user ? (
            <div className="flex items-center gap-2 sm:gap-3">
              <span className="hidden max-w-[180px] truncate text-[13px] text-white/60 md:inline">
                {user.name || user.email}
              </span>
              {user.role === "user" && <PointsBadge points={points} />}
              <button
                onClick={async () => {
                  await logout();
                  router.push("/");
                }}
                className="whitespace-nowrap rounded-md border border-white/10 bg-white/[0.06] px-2.5 py-1.5 text-[13px] font-semibold text-white/85 transition hover:bg-white/10 sm:px-3"
              >
                Log Out
              </button>
            </div>
          ) : pathname === "/login" || pathname === "/signup" ? null : (
            <>
              <div className="hidden md:block"><LoginBox /></div>
              <div className="flex gap-2 md:hidden">
                <Link href="/login" className="rounded-md border border-white/10 bg-white/[0.08] px-3 py-1.5 text-[13px] font-semibold text-white">Login</Link>
                <Link href="/signup" className="rounded-md bg-[#e8334a] px-3 py-1.5 text-[13px] font-semibold text-white shadow-[0_0_14px_rgba(232,51,74,.45)]">Register</Link>
              </div>
            </>
          )}
        </div>
      </div>

      <nav aria-label="Main" className="border-t border-white/[0.06]">
        <div className="no-scrollbar mx-auto flex max-w-6xl gap-1 overflow-x-auto px-4 py-1.5 sm:py-2">
          {items.map(({ href, label }) => {
            const active = href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(href + "/");
            return (
              <Link
                key={href}
                href={href}
                className={`whitespace-nowrap rounded-md px-2.5 py-1.5 text-[12.5px] font-medium transition sm:px-3 sm:text-[13px] ${
                  active ? "bg-white/[0.09] text-white" : "text-white/60 hover:bg-white/[0.06] hover:text-white"
                }`}
              >
                {label}
              </Link>
            );
          })}
        </div>
      </nav>
    </header>
  );
}
