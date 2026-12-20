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
  "h-[30px] w-full rounded-[3px] border border-white/40 bg-[#f1d9dc] px-2.5 text-[13px] text-gray-800 outline-none placeholder:text-gray-500 focus:bg-white sm:w-[134px]";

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
      <p className="text-[13px] font-bold text-white">Member Login</p>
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
          className="h-[30px] rounded-[3px] border border-gray-300 bg-gradient-to-b from-white to-gray-100 px-3 text-[13px] font-bold text-gray-800 shadow-sm hover:from-gray-50 disabled:opacity-60"
        >
          {busy ? "…" : "Login"}
        </button>
        <Link href="/signup" className="text-[13px] text-white/90 hover:underline">
          Register
        </Link>
      </div>
      {error && <p className="mt-1.5 text-[12px] font-medium text-[#ffd2d6]">{error}</p>}
    </form>
  );
}

export default function SiteHeader() {
  const pathname = usePathname();
  const router = useRouter();
  const { user, points, loading, logout } = useAuth();
  const items = !user ? GUEST_NAV : user.role === "admin" ? ADMIN_NAV : USER_NAV;

  return (
    <header className="relative z-10 bg-gradient-to-b from-crimson-light via-crimson to-crimson-dark pb-0 shadow-[0_2px_0_rgba(0,0,0,.18)]">
      <div className="mx-auto max-w-[920px] px-4 pt-6">
        <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-start">
          <div className="flex items-center gap-4">
            <Link href={user ? (user.role === "admin" ? "/admin" : "/home") : "/"} aria-label="FlyDollar home">
              <Logo size="header" className="drop-shadow-[0_0_1.5px_rgba(255,255,255,.55)] brightness-125" />
            </Link>
            <p className="hidden max-w-[150px] text-[13px] leading-snug text-white/85 md:block">
              Earn Rewards for Everyday Tasks
            </p>
          </div>

          <div className="min-h-[52px]">
            {loading ? null : user ? (
              <div className="flex items-center gap-3 text-white">
                <span className="hidden max-w-[180px] truncate text-[13px] text-white/90 sm:inline">
                  {user.name || user.email}
                </span>
                {user.role === "user" && <PointsBadge points={points} />}
                <button
                  onClick={async () => {
                    await logout();
                    router.push("/");
                  }}
                  className="text-[13px] font-medium text-white/90 hover:underline"
                >
                  Log Out
                </button>
              </div>
            ) : (
              <LoginBox />
            )}
          </div>
        </div>

        {/* Tab bar straddles the header's bottom edge, like the reference design */}
        <nav
          aria-label="Main"
          className="no-scrollbar relative mt-6 -mb-[22px] translate-y-0 flex overflow-x-auto rounded-[6px] border border-gray-300 bg-gradient-to-b from-white to-[#e9e9e9] shadow-[0_2px_5px_rgba(0,0,0,.25)]"
        >
          {items.map(({ href, label }) => {
            const active = href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(href + "/");
            return (
              <Link
                key={href}
                href={href}
                className={`whitespace-nowrap border-r border-gray-300 px-[18px] py-[10px] text-[15px] transition first:rounded-l-[5px] ${
                  active
                    ? "bg-gradient-to-b from-crimson-light to-crimson-dark font-medium text-white"
                    : "text-gray-700 hover:bg-white hover:text-brand-600"
                }`}
              >
                {label}
              </Link>
            );
          })}
        </nav>
      </div>
    </header>
  );
}
