"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import SiteShell from "./SiteShell";
import { useAuth } from "./providers/AuthProvider";
import { api } from "@/lib/client";
import PaperPlane from "./PaperPlane";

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

  const label = "block text-[17px] font-medium";
  const field =
    "mt-2 w-full border-2 border-field bg-deep px-4 py-3 text-[18px] text-ink outline-none placeholder:text-gray-400 focus:border-mint";

  return (
    <SiteShell>
      <div className="grid items-center gap-x-16 gap-y-12 lg:grid-cols-[minmax(0,460px)_minmax(0,1fr)]">
        <div>
          <h1 className="text-[clamp(48px,7vw,88px)] font-extrabold leading-[0.9] tracking-[-0.05em]">
            {mode === "login" ? "Welcome back" : "Join free"}
          </h1>
          <p className="mt-5 text-[20px] leading-[1.4] text-gray-700">
            {mode === "login"
              ? "Log in to earn points and cash out."
              : "Take surveys, complete offers and cash out. No credit card needed."}
          </p>

          <form onSubmit={submit} className="mt-8 space-y-5">
            {mode === "signup" && (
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
              <label htmlFor="password" className={label}>Password</label>
              <div className="relative">
                <input
                  id="password"
                  type={showPw ? "text" : "password"}
                  autoComplete={mode === "login" ? "current-password" : "new-password"}
                  aria-describedby={mode === "signup" ? "password-help" : undefined}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className={`${field} pr-20`}
                />
                <button
                  type="button"
                  onClick={() => setShowPw((v) => !v)}
                  className="absolute bottom-0 right-0 px-4 py-3.5 text-[16px] font-medium text-brand-400 hover:underline"
                  aria-label={showPw ? "Hide password" : "Show password"}
                >
                  {showPw ? "Hide" : "Show"}
                </button>
              </div>
              {mode === "signup" && <p id="password-help" className="mt-2 text-[16px] text-gray-500">6 characters or more.</p>}
            </div>

            {error && <p role="alert" className="bg-red-500/15 px-4 py-3 text-[17px] text-red-300">{error}</p>}

            <button type="submit" disabled={busy} className="fd-btn w-full py-4 text-[20px] disabled:opacity-60">
              {busy ? "Please wait…" : mode === "login" ? "Log in" : "Create your free account"}
            </button>
          </form>

          <p className="mt-7 text-[17px] text-gray-700">
            {mode === "login" ? "New here?" : "Already have an account?"}{" "}
            <Link href={mode === "login" ? "/signup" : "/login"} className="font-semibold text-brand-400 hover:underline">
              {mode === "login" ? "Join free" : "Log in"}
            </Link>
          </p>
        </div>
        <div className="fd-plane hidden min-w-0 lg:block">
          <PaperPlane />
        </div>
      </div>
    </SiteShell>
  );
}
