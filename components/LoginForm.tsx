"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import Logo from "./Logo";
import { useRewards } from "./providers/RewardsProvider";
import { MailIcon, LockIcon, EyeIcon, EyeOffIcon } from "./Icons";

export default function LoginForm() {
  const router = useRouter();
  const { login } = useRewards();

  const [role, setRole] = useState<"user" | "admin">("user");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPw, setShowPw] = useState(false);
  const [remember, setRemember] = useState(true);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (!email || !password) {
      setError("Please enter your email and password.");
      return;
    }
    setLoading(true);
    // Mock auth
    setTimeout(() => {
      login(email, role);
      router.push(role === "admin" ? "/wallet" : "/offers");
    }, 400);
  };

  const field =
    "w-full rounded-xl border border-transparent bg-white/[0.06] py-3.5 pl-11 text-[15px] text-ink outline-none transition placeholder:text-gray-400 hover:bg-white/[0.08] focus:border-gold/70 focus:bg-white/[0.08] focus:ring-4 focus:ring-gold/10";

  return (
    <div className="relative flex min-h-screen flex-col items-center justify-center overflow-hidden bg-bg px-5 py-10">
      {/* single soft glow behind the logo */}
      <div
        aria-hidden
        className="pointer-events-none absolute left-1/2 top-0 h-[420px] w-[720px] -translate-x-1/2 -translate-y-1/3 rounded-full bg-gold/[0.07] blur-[100px]"
      />

      <div className="relative w-full max-w-[400px]">
        <div className="mb-10 flex justify-center">
          <Logo size="lg" />
        </div>

        <h1 className="text-center text-[28px] font-bold tracking-tight text-ink">
          Welcome back
        </h1>
        <p className="mt-1.5 text-center text-sm text-gray-500">
          Sign in to access your rewards
        </p>

        {/* Role tabs */}
        <div className="mt-8 grid grid-cols-2 border-b border-white/10">
          {(["user", "admin"] as const).map((r) => (
            <button
              key={r}
              type="button"
              onClick={() => setRole(r)}
              className={`-mb-px border-b-2 pb-3 text-sm font-semibold transition ${
                role === r
                  ? "border-gold text-gold"
                  : "border-transparent text-gray-400 hover:text-ink"
              }`}
            >
              {r === "user" ? "User" : "Admin"}
            </button>
          ))}
        </div>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div className="relative">
            <MailIcon className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-gray-400" />
            <input
              type="email"
              aria-label="Email address"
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
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Password"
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

          <div className="flex items-center justify-between pt-1">
            <label className="flex cursor-pointer items-center gap-2 text-sm text-gray-500">
              <input
                type="checkbox"
                checked={remember}
                onChange={(e) => setRemember(e.target.checked)}
                className="h-4 w-4 rounded"
              />
              Remember me
            </label>
            <button type="button" className="text-sm font-medium text-gold hover:underline">
              Forgot password?
            </button>
          </div>

          {error && (
            <p className="rounded-lg bg-red-500/15 px-3 py-2 text-sm text-red-300">{error}</p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-xl bg-gold py-3.5 text-[15px] font-semibold text-bg shadow-[0_8px_24px_rgba(212,175,97,.25)] transition hover:bg-brand-700 active:scale-[.99] disabled:opacity-60"
          >
            {loading ? "Signing in..." : "Sign In"}
          </button>
        </form>

        <p className="mt-8 text-center text-sm text-gray-500">
          Don&apos;t have an account?{" "}
          <button className="font-semibold text-gold hover:underline">Sign up</button>
        </p>
      </div>
    </div>
  );
}
