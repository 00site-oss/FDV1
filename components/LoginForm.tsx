"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import Logo from "./Logo";
import { useRewards } from "./providers/RewardsProvider";
import {
  MailIcon,
  LockIcon,
  EyeIcon,
  EyeOffIcon,
  GoogleIcon,
  AppleIcon,
} from "./Icons";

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

  return (
    <div className="bg-mesh flex min-h-screen flex-col items-center justify-center px-4 py-10">
      {/* Brand */}
      <div className="mb-6 flex flex-col items-center gap-2 text-center">
        <Logo size="lg" />
        <p className="text-sm text-gray-500">
          Welcome back! Access your rewards
        </p>
      </div>

      {/* Card */}
      <div className="w-full max-w-md rounded-2xl border border-gray-100 bg-surface p-6 shadow-soft">
        {/* Role Toggle */}
        <div className="mb-5 grid grid-cols-2 gap-1 rounded-full bg-gray-100 p-1">
          {(["user", "admin"] as const).map((r) => (
            <button
              key={r}
              type="button"
              onClick={() => setRole(r)}
              className={`rounded-full py-2 text-sm font-semibold capitalize transition ${
                role === r
                  ? "bg-brand-600 text-bg shadow-sm"
                  : "text-gray-600 hover:text-ink"
              }`}
            >
              {r === "user" ? "User" : "Admin"}
            </button>
          ))}
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Email */}
          <div>
            <label className="mb-1.5 block text-sm font-medium text-ink">
              Email address
            </label>
            <div className="relative">
              <MailIcon className="pointer-events-none absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-gray-400" />
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@example.com"
                className="w-full rounded-xl border border-gray-200 bg-surface py-2.5 pl-10 pr-3 text-sm outline-none transition placeholder:text-gray-400 focus:border-brand-500 focus:ring-4 focus:ring-brand-100"
              />
            </div>
          </div>

          {/* Password */}
          <div>
            <label className="mb-1.5 block text-sm font-medium text-ink">
              Password
            </label>
            <div className="relative">
              <LockIcon className="pointer-events-none absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-gray-400" />
              <input
                type={showPw ? "text" : "password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full rounded-xl border border-gray-200 bg-surface py-2.5 pl-10 pr-10 text-sm outline-none transition placeholder:text-gray-400 focus:border-brand-500 focus:ring-4 focus:ring-brand-100"
              />
              <button
                type="button"
                onClick={() => setShowPw((s) => !s)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                aria-label="Toggle password visibility"
              >
                {showPw ? (
                  <EyeOffIcon className="h-5 w-5" />
                ) : (
                  <EyeIcon className="h-5 w-5" />
                )}
              </button>
            </div>
          </div>

          {/* Remember / Forgot */}
          <div className="flex items-center justify-between">
            <label className="flex cursor-pointer items-center gap-2 text-sm text-gray-600">
              <input
                type="checkbox"
                checked={remember}
                onChange={(e) => setRemember(e.target.checked)}
                className="h-4 w-4 rounded border-gray-300 text-brand-600 focus:ring-brand-500"
              />
              Remember me
            </label>
            <button
              type="button"
              className="text-sm font-medium text-brand-600 hover:underline"
            >
              Forgot password?
            </button>
          </div>

          {error && (
            <p className="rounded-lg bg-red-500/15 px-3 py-2 text-sm text-red-300">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-xl bg-brand-600 py-3 text-sm font-semibold text-bg shadow-sm transition hover:bg-brand-700 disabled:opacity-60"
          >
            {loading ? "Signing in..." : "Sign In"}
          </button>
        </form>

        {/* Divider */}
        <div className="my-5 flex items-center gap-3">
          <div className="h-px flex-1 bg-gray-200" />
          <span className="text-xs text-gray-400">or continue with</span>
          <div className="h-px flex-1 bg-gray-200" />
        </div>

        {/* Social */}
        <div className="grid grid-cols-2 gap-3">
          <button
            type="button"
            onClick={() => {
              login("google.user@example.com", role);
              router.push(role === "admin" ? "/wallet" : "/offers");
            }}
            className="flex items-center justify-center gap-2 rounded-xl border border-gray-200 bg-surface py-2.5 text-sm font-medium text-ink transition hover:bg-gray-50"
          >
            <GoogleIcon className="h-5 w-5" /> Google
          </button>
          <button
            type="button"
            onClick={() => {
              login("apple.user@example.com", role);
              router.push(role === "admin" ? "/wallet" : "/offers");
            }}
            className="flex items-center justify-center gap-2 rounded-xl border border-gray-200 bg-surface py-2.5 text-sm font-medium text-ink transition hover:bg-gray-50"
          >
            <AppleIcon className="h-5 w-5" /> Apple
          </button>
        </div>
      </div>

      <p className="mt-6 text-sm text-gray-500">
        Don't have an account?{" "}
        <button className="font-semibold text-brand-600 hover:underline">
          Sign up
        </button>
      </p>
    </div>
  );
}
