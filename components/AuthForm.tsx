"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Logo from "./Logo";
import { useAuth } from "./providers/AuthProvider";
import { api } from "@/lib/client";
import { MailIcon, LockIcon, EyeIcon, EyeOffIcon, UserIcon } from "./Icons";

export default function AuthForm() {
  const router = useRouter();
  const { user, loading, refresh } = useAuth();
  const [mode, setMode] = useState<"login" | "signup">("login");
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
    "w-full rounded-xl border border-transparent bg-white/[0.06] py-3.5 pl-11 text-[15px] text-ink outline-none transition placeholder:text-gray-400 hover:bg-white/[0.08] focus:border-gold/70 focus:bg-white/[0.08] focus:ring-4 focus:ring-gold/10";

  return (
    <div className="relative flex min-h-screen flex-col items-center justify-center overflow-hidden bg-bg px-5 py-10">
      <div
        aria-hidden
        className="pointer-events-none absolute left-1/2 top-0 h-[420px] w-[720px] -translate-x-1/2 -translate-y-1/3 rounded-full bg-gold/[0.07] blur-[100px]"
      />
      <div className="relative w-full max-w-[400px]">
        <div className="mb-10 flex justify-center">
          <Logo size="lg" />
        </div>

        <h1 className="text-center text-[28px] font-bold tracking-tight text-ink">
          {mode === "login" ? "Welcome back" : "Create your account"}
        </h1>
        <p className="mt-1.5 text-center text-sm text-gray-500">
          {mode === "login"
            ? "Sign in to see your tasks and Overall Score"
            : "Sign up, complete tasks, cash out your score"}
        </p>

        <form onSubmit={submit} className="mt-8 space-y-4">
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

          {error && (
            <p className="rounded-lg bg-red-500/15 px-3 py-2 text-sm text-red-300">{error}</p>
          )}

          <button
            type="submit"
            disabled={busy}
            className="w-full rounded-xl bg-gold py-3.5 text-[15px] font-semibold text-bg shadow-[0_8px_24px_rgba(212,175,97,.25)] transition hover:bg-brand-700 active:scale-[.99] disabled:opacity-60"
          >
            {busy ? "Please wait..." : mode === "login" ? "Sign In" : "Sign Up"}
          </button>
        </form>

        <p className="mt-8 text-center text-sm text-gray-500">
          {mode === "login" ? "Don't have an account?" : "Already have an account?"}{" "}
          <button
            type="button"
            onClick={() => {
              setMode(mode === "login" ? "signup" : "login");
              setError("");
            }}
            className="font-semibold text-gold hover:underline"
          >
            {mode === "login" ? "Sign up" : "Sign in"}
          </button>
        </p>
      </div>
    </div>
  );
}
