"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import SiteShell from "./SiteShell";
import { useAuth } from "./providers/AuthProvider";
import { api } from "@/lib/client";
import { MailIcon, LockIcon, EyeIcon, EyeOffIcon, UserIcon } from "./Icons";

export default function AuthForm({ mode }: { mode: "login" | "signup" }) {
  const router = useRouter();
  const { user, loading, refresh } = useAuth();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPw, setShowPw] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!loading && user) router.replace(user.role === "admin" ? "/admin" : "/home");
  }, [loading, user, router]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (!email || !password) return setError("Please enter your email and password.");
    setBusy(true);
    try {
      const r = await api<{ role: string }>(`/api/auth/${mode}`, {
        body: { email, password, name },
      });
      await refresh();
      router.replace(r.role === "admin" ? "/admin" : "/home");
    } catch (err) {
      setError((err as Error).message);
      setBusy(false);
    }
  };

  const field =
    "w-full rounded-[4px] border border-gray-300 bg-white py-3 pl-11 text-[15px] text-ink outline-none transition placeholder:text-gray-400 focus:border-brand-600 focus:ring-2 focus:ring-brand-600/15";

  return (
    <SiteShell>
      <div className="mx-auto max-w-[420px] rounded-lg border border-gray-300 bg-surface p-6 shadow-card sm:p-8">
        <h1 className="text-center text-[24px] font-bold text-brand-700">
          {mode === "login" ? "Welcome back" : "Join Free Now"}
        </h1>
        <p className="mt-1.5 text-center text-sm text-gray-500">
          {mode === "login"
            ? "Sign in to see your tasks and Overall Score"
            : "Sign up, complete tasks, cash out your score"}
        </p>

        <form onSubmit={submit} className="mt-6 space-y-4">
          {mode === "signup" && (
            <div className="relative">
              <UserIcon className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-gray-400" />
              <input
                aria-label="Name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Name (optional)"
                className={`${field} pr-4`}
              />
            </div>
          )}
          <div className="relative">
            <MailIcon className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-gray-400" />
            <input
              type="email"
              aria-label="Email address"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Email address"
              className={`${field} pr-4`}
            />
          </div>
          <div className="relative">
            <LockIcon className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-gray-400" />
            <input
              type={showPw ? "text" : "password"}
              aria-label="Password"
              autoComplete={mode === "login" ? "current-password" : "new-password"}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder={mode === "signup" ? "Password (6+ characters)" : "Password"}
              className={`${field} pr-12`}
            />
            <button
              type="button"
              onClick={() => setShowPw((v) => !v)}
              className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 hover:text-ink"
              aria-label="Toggle password visibility"
            >
              {showPw ? <EyeOffIcon className="h-5 w-5" /> : <EyeIcon className="h-5 w-5" />}
            </button>
          </div>

          {error && <p className="rounded bg-red-500/15 px-3 py-2 text-sm text-red-700">{error}</p>}

          <button
            type="submit"
            disabled={busy}
            className="w-full rounded-[5px] border border-brand-800 bg-gradient-to-b from-crimson-light to-crimson-dark py-3 text-[16px] font-bold text-white shadow-[0_2px_6px_rgba(0,0,0,.25)] transition hover:brightness-110 active:scale-[.99] disabled:opacity-60"
          >
            {busy ? "Please wait..." : mode === "login" ? "Sign In" : "Sign Up"}
          </button>
        </form>

        <p className="mt-6 text-center text-sm text-gray-500">
          {mode === "login" ? "Don't have an account?" : "Already have an account?"}{" "}
          <Link
            href={mode === "login" ? "/signup" : "/login"}
            className="font-semibold text-brand-600 hover:underline"
          >
            {mode === "login" ? "Sign up" : "Sign in"}
          </Link>
        </p>
      </div>
    </SiteShell>
  );
}
