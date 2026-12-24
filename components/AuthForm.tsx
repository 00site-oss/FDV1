"use client";

import React, { useEffect, useId, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import Shell from "./Shell";
import { useAuth } from "./providers/AuthProvider";
import { api } from "@/lib/client";

type Mode = "login" | "signup";

/** Log in and sign up pages. */
export default function AuthForm({ mode }: { mode: Mode }) {
  return (
    <Shell>
      <div className="grid items-center gap-8 md:min-h-[394px] md:grid-cols-2">
        <div>
          <h1 className="text-[22px] leading-tight">{mode === "login" ? "Welcome back" : "Join free"}</h1>
          <p className="mt-1 text-gray-700">
            {mode === "login" ? "Log in to earn points and cash out." : "Take surveys, complete offers and cash out. No credit card needed."}
          </p>
          <AuthFields mode={mode} askName />
        </div>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/mark.svg" alt="" className="mx-auto hidden w-[200px] md:block" />
      </div>
    </Shell>
  );
}

/** The form itself, also used in the side panel of the homepage. Sends signed-in visitors to their own page. */
export function AuthFields({ mode, askName = false }: { mode: Mode; askName?: boolean }) {
  const router = useRouter();
  const { user, loading, refresh } = useAuth();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPw, setShowPw] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const id = useId();

  useEffect(() => {
    if (!loading && user) router.replace(user.role === "admin" ? "/admin" : "/home");
  }, [loading, user, router]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (!email || !password) return setError("Please enter your email and password.");
    setBusy(true);
    try {
      const r = await api<{ role: string }>(`/api/auth/${mode}`, { body: { email, password, name } });
      await refresh();
      router.replace(r.role === "admin" ? "/admin" : "/home");
    } catch (err) {
      setError((err as Error).message);
      setBusy(false);
    }
  };

  const label = "block font-semibold";
  const field = "mt-1 h-11 w-full border border-field bg-deep px-3 text-[16px] font-normal text-ink outline-none focus:border-mint md:text-[14px]";

  return (
    <>
      <form onSubmit={submit} className="mt-4 space-y-3">
        {mode === "signup" && askName && (
          <label className={label}>
            Name (optional)
            <input autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} className={field} />
          </label>
        )}
        <label className={label}>
          Email address
          <input type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} className={field} />
        </label>
        <div>
          <label htmlFor={`${id}pw`} className={label}>Password</label>
          <div className="relative">
            <input
              id={`${id}pw`}
              type={showPw ? "text" : "password"}
              autoComplete={mode === "login" ? "current-password" : "new-password"}
              aria-describedby={mode === "signup" ? `${id}help` : undefined}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className={`${field} pr-16`}
            />
            <button type="button" onClick={() => setShowPw((v) => !v)} className="absolute bottom-0 right-0 h-11 px-3 text-[13px] font-semibold text-brand-400 hover:underline" aria-label={showPw ? "Hide password" : "Show password"}>
              {showPw ? "Hide" : "Show"}
            </button>
          </div>
          {mode === "signup" && <p id={`${id}help`} className="mt-1 text-[13px] text-gray-500">6 characters or more.</p>}
        </div>
        {error && <p role="alert" className="bg-red-500/15 px-3 py-2 text-red-300">{error}</p>}
        <button type="submit" disabled={busy} className="fd-btn w-full py-3 text-[15px] disabled:opacity-60">
          {busy ? "Please wait…" : mode === "login" ? "Log in" : "Create your free account"}
        </button>
        {mode === "signup" && (
          <p className="text-[13px] text-gray-600">
            By joining you confirm you&apos;re 18 or over and agree to the{" "}
            <Link href="/terms" className="text-gray-800 underline hover:text-ink">Terms of Service</Link> and{" "}
            <Link href="/privacy" className="text-gray-800 underline hover:text-ink">Privacy Policy</Link>.
          </p>
        )}
      </form>
      <p className="mt-4 text-gray-700">
        {mode === "login" ? "New here?" : "Already have an account?"}{" "}
        <Link href={mode === "login" ? "/signup" : "/login"} className="font-semibold text-brand-400 hover:underline">{mode === "login" ? "Join free" : "Log in"}</Link>
      </p>
    </>
  );
}
