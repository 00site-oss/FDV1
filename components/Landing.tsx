"use client";

import React, { useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import Logo from "./Logo";
import { useAuth } from "./providers/AuthProvider";
import { api } from "@/lib/client";

const FEATURES = [
  {
    title: "Paid Surveys",
    text: "Take short market research surveys on brands you know and earn instant rewards.",
    cta: "View Surveys",
    href: "/home",
    primary: false,
  },
  {
    title: "Offers & Tasks",
    text: "Discover free apps, videos, and partner offers tailored to your interests.",
    cta: "Browse Offers",
    href: "/home",
    primary: false,
  },
  {
    title: "Daily Check-In",
    text: "Claim your free daily point bonus every 24 hours and build your streak.",
    cta: "Claim Bonus",
    href: "/profile",
    primary: true,
  },
  {
    title: "Cash Out",
    text: "Redeem earnings via PayPal, Bank Transfer, or popular Gift Cards.",
    cta: "Request Payout",
    href: "/wallet",
    primary: false,
  },
];

const STEPS = [
  { n: 1, title: "Join Free", text: "Create your free account in seconds and get a $1 bonus." },
  { n: 2, title: "Complete Tasks", text: "Take surveys, check in daily, and complete partner offers." },
  { n: 3, title: "Get Paid", text: "Cash out securely via PayPal, bank transfer, or gift cards." },
];

const NAV = [
  { href: "/", label: "Home" },
  { href: "/home", label: "Surveys" },
  { href: "/home", label: "Offers" },
  { href: "/profile", label: "Daily Check-In" },
  { href: "/wallet", label: "Cash Out" },
  { href: "/signup", label: "Refer & Earn" },
  { href: "/", label: "FAQ" },
];

const ICONS = [
  <svg key="s" className="h-7 w-7" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}><path strokeLinecap="round" strokeLinejoin="round" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4" /></svg>,
  <svg key="o" className="h-7 w-7" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}><path strokeLinecap="round" strokeLinejoin="round" d="M12 8v13m0-13V6a2 2 0 112 2h-2zm0 0V5.5A2.5 2.5 0 109.5 8H12zm-7 4h14M5 12a2 2 0 110-4h14a2 2 0 110 4M5 12v7a2 2 0 002 2h10a2 2 0 002-2v-7" /></svg>,
  <svg key="d" className="h-7 w-7" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}><path strokeLinecap="round" strokeLinejoin="round" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" /></svg>,
  <svg key="c" className="h-7 w-7" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}><path strokeLinecap="round" strokeLinejoin="round" d="M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z" /></svg>,
];

function LoginBox() {
  const router = useRouter();
  const { refresh } = useAuth();
  const [email, setEmail] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [error, setError] = React.useState("");
  const [busy, setBusy] = React.useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (!email || !password) return setError("Enter email and password.");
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
    <form onSubmit={submit} className="flex flex-wrap items-center gap-2">
      <span className="hidden text-xs font-medium text-white/70 sm:inline">Member Login</span>
      <input type="email" placeholder="Username" value={email} onChange={(e) => setEmail(e.target.value)}
        className="h-8 w-[120px] rounded-md border border-white/20 bg-white/10 px-2.5 text-sm text-white placeholder:text-white/40 outline-none focus:border-pink-400/50 focus:bg-white/15" />
      <input type="password" placeholder="Password" value={password} onChange={(e) => setPassword(e.target.value)}
        className="h-8 w-[120px] rounded-md border border-white/20 bg-white/10 px-2.5 text-sm text-white placeholder:text-white/40 outline-none focus:border-pink-400/50 focus:bg-white/15" />
      <button type="submit" disabled={busy}
        className="h-8 rounded-md bg-white/15 px-3 text-sm font-semibold text-white hover:bg-white/25 disabled:opacity-60">
        {busy ? "…" : "Login"}
      </button>
      <Link href="/signup"
        className="h-8 rounded-md bg-gradient-to-r from-pink-500 to-rose-600 px-3 text-sm font-semibold leading-8 text-white shadow-lg shadow-rose-500/30 hover:brightness-110">
        Register
      </Link>
      {error && <p className="w-full text-xs text-rose-300">{error}</p>}
    </form>
  );
}

export default function Landing() {
  const router = useRouter();
  const { user, loading, logout } = useAuth();

  useEffect(() => {
    if (!loading && user) router.replace(user.role === "admin" ? "/admin" : "/home");
  }, [loading, user, router]);

  return (
    <div className="min-h-screen bg-[#0a0612] text-white">
      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="absolute -left-32 top-0 h-[500px] w-[500px] rounded-full bg-rose-900/30 blur-[120px]" />
        <div className="absolute -right-20 top-40 h-[400px] w-[400px] rounded-full bg-fuchsia-900/20 blur-[100px]" />
        <div className="absolute bottom-0 left-1/3 h-[300px] w-[600px] rounded-full bg-red-950/40 blur-[100px]" />
      </div>

      <header className="relative z-20 border-b border-white/5">
        <div className="mx-auto flex max-w-6xl flex-col gap-3 px-4 py-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <Link href="/" aria-label="FlyDollar home">
              <Logo size="header" className="brightness-110 drop-shadow-[0_0_8px_rgba(255,80,120,.4)]" />
            </Link>
            <p className="hidden text-xs leading-snug text-white/50 md:block">
              Earn Rewards for Everyday Tasks · Est. 2012
            </p>
          </div>
          <div className="flex items-center">
            {loading ? null : user ? (
              <div className="flex items-center gap-3 text-sm">
                <span className="text-white/70">{user.name || user.email}</span>
                <button onClick={async () => { await logout(); router.push("/"); }}
                  className="rounded-md bg-white/10 px-3 py-1.5 hover:bg-white/20">Log Out</button>
              </div>
            ) : (
              <LoginBox />
            )}
          </div>
        </div>
        <nav className="mx-auto flex max-w-6xl gap-1 overflow-x-auto px-4 pb-3">
          {NAV.map((item) => (
            <Link key={item.label} href={item.href}
              className={`whitespace-nowrap rounded-full px-3.5 py-1.5 text-sm font-medium transition ${
                item.label === "Home" ? "bg-white/15 text-white" : "text-white/60 hover:bg-white/10 hover:text-white"
              }`}>{item.label}</Link>
          ))}
        </nav>
      </header>

      <main className="relative z-10 mx-auto max-w-6xl px-4 pb-16 pt-8">
        <section className="relative overflow-hidden rounded-2xl border border-white/10 bg-gradient-to-br from-[#2a0a18] via-[#1a0610] to-[#0d0410] p-6 shadow-2xl shadow-rose-950/50 sm:p-10">
          <div className="pointer-events-none absolute -right-20 -top-20 h-72 w-72 rounded-full bg-rose-600/20 blur-3xl" />
          <div className="pointer-events-none absolute bottom-0 right-1/4 h-40 w-40 rounded-full bg-pink-500/15 blur-2xl" />
          <div className="relative grid items-center gap-8 lg:grid-cols-[1.2fr_1fr]">
            <div>
              <div className="mb-5"><Logo size="lg" className="brightness-110" /></div>
              <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 text-xs font-medium text-emerald-300">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                100% Free to Join · Instant Rewards
              </div>
              <h1 className="text-3xl font-bold leading-tight tracking-tight sm:text-4xl lg:text-5xl">
                Earn Cash &amp; Rewards<br />Online
              </h1>
              <p className="mt-4 max-w-md text-base leading-relaxed text-white/70">
                Complete simple tasks, share your opinions, and claim daily rewards. Always 100% free to join.
              </p>
              <Link href="/signup"
                className="mt-6 inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-rose-500 to-pink-600 px-6 py-3.5 text-base font-bold text-white shadow-lg shadow-rose-500/40 transition hover:brightness-110">
                Join Free Now
                <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M13 7l5 5m0 0l-5 5m5-5H6" />
                </svg>
              </Link>
              <p className="mt-3 flex items-center gap-1.5 text-sm text-white/50">
                <svg className="h-4 w-4 text-emerald-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                </svg>
                Takes 30 seconds · $1.00 Sign-up Bonus
              </p>
            </div>
            <div className="rounded-xl border border-white/10 bg-white/5 p-5 backdrop-blur-sm">
              <div className="mb-4 flex items-center justify-between">
                <span className="text-sm font-semibold text-white/80">Payout Partners</span>
                <span className="rounded-full bg-emerald-500/20 px-2.5 py-0.5 text-xs font-medium text-emerald-300">Instant</span>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="flex flex-col items-center justify-center rounded-lg border border-white/10 bg-white/5 px-3 py-4">
                  <span className="text-lg font-bold tracking-tight text-[#003087]">Pay<span className="text-[#009cde]">Pal</span></span>
                  <span className="mt-1 text-[11px] text-white/40">Fast payouts</span>
                </div>
                <div className="flex flex-col items-center justify-center rounded-lg border border-white/10 bg-white/5 px-3 py-4">
                  <span className="text-sm font-bold tracking-tight"><span className="text-white">amazon</span><span className="text-amber-400"> gift cards</span></span>
                  <span className="mt-1 text-[11px] text-white/40">Popular choice</span>
                </div>
                <div className="flex flex-col items-center justify-center rounded-lg border border-white/10 bg-white/5 px-3 py-4">
                  <span className="text-base font-bold text-white">$1.4M+</span>
                  <span className="mt-1 text-[11px] text-white/40">Paid Out</span>
                </div>
                <div className="flex flex-col items-center justify-center rounded-lg border border-white/10 bg-white/5 px-3 py-4">
                  <span className="text-sm font-bold text-white">Bank Transfer</span>
                  <span className="mt-1 text-[11px] text-white/40">&amp; More</span>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/10 bg-white/5 px-4 py-3 text-sm backdrop-blur-sm">
          <div className="flex flex-wrap items-center gap-3">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-rose-500/20 px-2.5 py-0.5 text-xs font-semibold text-rose-300">
              <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-rose-400" />LIVE
            </span>
            <span className="text-white/50">Recent Payouts:</span>
            <span className="text-white/80">david_m ($12.50 via PayPal)</span>
            <span className="hidden text-white/30 sm:inline">·</span>
            <span className="hidden text-white/80 sm:inline">sarah_k ($5.00 Amazon GC)</span>
            <span className="hidden text-white/30 md:inline">·</span>
            <span className="hidden text-white/80 md:inline">jason_b ($15.00 via PayPal)</span>
          </div>
          <span className="rounded-full border border-white/10 bg-white/5 px-3 py-1 text-xs text-white/60">Total paid out: $1,428,510+</span>
        </section>

        <section className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {FEATURES.map((f, i) => (
            <div key={f.title} className="flex flex-col rounded-xl border border-white/10 bg-white/[0.04] p-5 backdrop-blur-sm transition hover:border-white/20 hover:bg-white/[0.07]">
              <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-lg bg-gradient-to-br from-rose-500/20 to-pink-600/10 text-rose-300">
                {ICONS[i]}
              </div>
              <h2 className="text-base font-bold text-white">{f.title}</h2>
              <p className="mt-2 flex-1 text-sm leading-relaxed text-white/55">{f.text}</p>
              <Link href={f.href}
                className={`mt-4 block rounded-lg px-4 py-2 text-center text-sm font-semibold transition ${
                  f.primary
                    ? "bg-gradient-to-r from-rose-500 to-pink-600 text-white shadow-md shadow-rose-500/30 hover:brightness-110"
                    : "border border-white/15 bg-white/5 text-white/90 hover:bg-white/10"
                }`}>{f.cta}</Link>
            </div>
          ))}
        </section>

        <section className="mt-14 text-center">
          <h2 className="text-2xl font-bold tracking-tight">How It Works</h2>
          <p className="mt-1 text-sm text-white/50">Start earning in three simple steps</p>
          <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-3">
            {STEPS.map((s) => (
              <div key={s.n} className="relative rounded-xl border border-white/10 bg-white/[0.04] px-5 py-6 text-left backdrop-blur-sm">
                <span className="mb-3 inline-flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-br from-rose-500 to-pink-600 text-sm font-bold text-white shadow-md shadow-rose-500/30">{s.n}</span>
                <h3 className="text-base font-bold text-white">{s.title}</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-white/55">{s.text}</p>
              </div>
            ))}
          </div>
        </section>
      </main>

      <footer className="relative z-10 border-t border-white/5 bg-black/30">
        <div className="mx-auto flex max-w-6xl flex-col items-center gap-4 px-4 py-6 sm:flex-row sm:justify-between">
          <div className="flex flex-wrap items-center justify-center gap-4 text-xs text-white/40">
            <span className="inline-flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-emerald-500" />SSL 256-Bit Secured</span>
            <span className="inline-flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-blue-400" />PayPal Verified</span>
            <span className="inline-flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-red-400" />McAfee Secure</span>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-4 text-xs text-white/40">
            <Link href="/" className="hover:text-white/70">About Us</Link>
            <Link href="/" className="hover:text-white/70">Privacy Policy</Link>
            <Link href="/" className="hover:text-white/70">Terms of Service</Link>
            <Link href="/" className="hover:text-white/70">Contact Support</Link>
          </div>
        </div>
        <div className="border-t border-white/5 py-3 text-center text-xs text-white/30">
          © {new Date().getFullYear()} FLY DOLLAR Rewards. All rights reserved.
        </div>
      </footer>
    </div>
  );
}
