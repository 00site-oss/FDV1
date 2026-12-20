"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import Logo from "./Logo";
import { useAuth } from "./providers/AuthProvider";
import { api } from "@/lib/client";

/* ---------- content (kept true to how FlyDollar works) ---------- */

const NAV = [
  { href: "/", label: "Home" },
  { href: "/home", label: "Tasks" },
  { href: "#daily", label: "Daily Goal" },
  { href: "/wallet", label: "Cash Out" },
  { href: "#how", label: "How It Works" },
  { href: "#faq", label: "FAQ" },
];

const FEATURES = [
  {
    title: "Write & Draw Tasks",
    text: "Quick tasks that open for 1 hour. Write and sketch what's asked — 80% match or better counts as correct.",
    cta: "View Tasks",
    href: "/home",
    primary: false,
    icon: "tasks",
  },
  {
    title: "Overall Score",
    text: "Every correct task grows your score — about 6 points for a perfect answer. It's your main balance.",
    cta: "See Your Score",
    href: "/profile",
    primary: false,
    icon: "score",
  },
  {
    title: "Daily Goal",
    text: "Open the app on task days and get 2 tasks correct to keep your Account Score at 100.",
    cta: "Today's Tasks",
    href: "/home",
    primary: true,
    icon: "daily",
  },
  {
    title: "Cash Out",
    text: "Convert points (10 = $0.07). Every $1.00 you earn unlocks a $1 gift card from the reward fund.",
    cta: "Open Wallet",
    href: "/wallet",
    primary: false,
    icon: "cash",
  },
];

const STEPS = [
  { n: "01", title: "Join Free", text: "Create your free account in seconds — no fees, no card needed." },
  { n: "02", title: "Complete Tasks", text: "Start tasks while they're open, write and draw, and get 2 correct each task day." },
  { n: "03", title: "Get Rewarded", text: "Convert your score to cash and redeem $1 gift cards from your Wallet." },
];

const FAQ = [
  {
    q: "Is FlyDollar free?",
    a: "Yes. Joining and doing tasks is free.",
  },
  {
    q: "How are tasks scored?",
    a: "Your text and drawing are compared with the correct answer and get a match percentage. 80% or more is Correct. Late answers lose 10%. You get one try per task.",
  },
  {
    q: "How much can I earn?",
    a: "Every 10 Overall Score points converts to $0.07. A perfect task adds about 6 points, so a $1 gift card takes roughly 26 perfect tasks.",
  },
  {
    q: "How do gift cards work?",
    a: "Every $1.00 of lifetime earnings unlocks a $1 gift card. It's paid from a shared reward fund that grows by $0.03 each time anyone converts 10 points. The admin doesn't add money, so cards are available once the fund has $1.",
  },
  {
    q: "What is the Account Score?",
    a: "It starts at 100. On a day with tasks, if you don't open the app or get fewer than 2 tasks correct, you lose 10. At 0 the account is suspended — you can appeal and, if approved, start again at 100.",
  },
];

type Stats = {
  members: number;
  cardsSent: number;
  paidCents: number;
  tasksDone: number;
  recent: { who: string; amountCents: number; at: string }[];
};

const money = (c: number) => `$${(c / 100).toFixed(2)}`;
const ago = (t: string) => {
  const m = Math.max(1, Math.round((Date.now() - new Date(t).getTime()) / 60000));
  if (m < 60) return `${m}m ago`;
  const h = Math.round(m / 60);
  return h < 48 ? `${h}h ago` : `${Math.round(h / 24)}d ago`;
};

/* ---------- icons & art ---------- */

const Icon = ({ name }: { name: string }) => {
  const p = { className: "h-[22px] w-[22px]", fill: "none", viewBox: "0 0 24 24", stroke: "currentColor", strokeWidth: 1.8, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };
  if (name === "tasks")
    return <svg {...p}><path d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4" /></svg>;
  if (name === "score")
    return <svg {...p}><path d="M12 8v13m0-13V6a2 2 0 112 2h-2zm0 0V5.5A2.5 2.5 0 109.5 8H12zm-7 4h14M5 12a2 2 0 110-4h14a2 2 0 110 4M5 12v7a2 2 0 002 2h10a2 2 0 002-2v-7" /></svg>;
  if (name === "daily")
    return (
      <span className="relative">
        <svg {...p}><path d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" /></svg>
        <svg className="absolute -bottom-1.5 -right-2 h-3.5 w-3.5 text-orange-400" viewBox="0 0 24 24" fill="currentColor"><path d="M12 2s5 5 5 10a5 5 0 01-10 0c0-2 1-3.5 1-3.5S9 11 10.5 11C10.5 7 12 2 12 2z" /></svg>
      </span>
    );
  return <svg {...p}><path d="M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z" /></svg>;
};

const Coin = ({ className = "" }: { className?: string }) => (
  <svg viewBox="0 0 40 40" className={className} aria-hidden>
    <defs>
      <radialGradient id="cg" cx=".35" cy=".3" r=".8"><stop offset="0" stopColor="#ffe08a" /><stop offset=".6" stopColor="#e9ad2c" /><stop offset="1" stopColor="#a8731a" /></radialGradient>
    </defs>
    <ellipse cx="20" cy="22" rx="17" ry="16" fill="#8a5d12" />
    <ellipse cx="20" cy="19" rx="17" ry="16" fill="url(#cg)" />
    <ellipse cx="20" cy="19" rx="11.5" ry="10.5" fill="none" stroke="#a8731a" strokeOpacity=".55" strokeWidth="1.6" />
  </svg>
);

const Bill = ({ className = "" }: { className?: string }) => (
  <svg viewBox="0 0 90 54" className={className} aria-hidden>
    <rect x="1" y="1" width="88" height="52" rx="5" fill="#3f9a5c" stroke="#2c7044" strokeWidth="2" />
    <rect x="7" y="7" width="76" height="40" rx="3" fill="none" stroke="#a9e0b6" strokeOpacity=".55" />
    <circle cx="45" cy="27" r="12" fill="#5cbb78" stroke="#a9e0b6" strokeOpacity=".7" />
    <text x="45" y="33" textAnchor="middle" fontSize="16" fontWeight="700" fill="#d8f5df" fontFamily="Arial">$</text>
  </svg>
);

const GiftCard = ({ className = "" }: { className?: string }) => (
  <svg viewBox="0 0 90 60" className={className} aria-hidden>
    <defs><linearGradient id="gcg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#ff7a6b" /><stop offset="1" stopColor="#e2344f" /></linearGradient></defs>
    <rect x="1" y="1" width="88" height="58" rx="7" fill="url(#gcg)" />
    <rect x="38" y="1" width="9" height="58" fill="#fff" fillOpacity=".85" />
    <rect x="1" y="24" width="88" height="9" fill="#fff" fillOpacity=".85" />
    <path d="M42 24c-8-10-18-8-14-2 3 4 14 2 14 2zm2 0c8-10 18-8 14-2-3 4-14 2-14 2z" fill="#fff" />
  </svg>
);

const BankCard = ({ className = "", tone = "gold" }: { className?: string; tone?: "gold" | "violet" }) => (
  <svg viewBox="0 0 90 58" className={className} aria-hidden>
    <defs>
      <linearGradient id={`bc-${tone}`} x1="0" y1="0" x2="1" y2="1">
        {tone === "gold" ? (<><stop offset="0" stopColor="#f6c86a" /><stop offset="1" stopColor="#c98a24" /></>) : (<><stop offset="0" stopColor="#8b6cf0" /><stop offset="1" stopColor="#4a33b8" /></>)}
      </linearGradient>
    </defs>
    <rect x="1" y="1" width="88" height="56" rx="7" fill={`url(#bc-${tone})`} />
    <rect x="1" y="12" width="88" height="9" fill="#000" fillOpacity=".25" />
    <rect x="10" y="30" width="16" height="12" rx="2" fill="#fff" fillOpacity=".6" />
    <circle cx="68" cy="44" r="6" fill="#ff4d5e" fillOpacity=".9" />
    <circle cx="76" cy="44" r="6" fill="#ffb347" fillOpacity=".9" />
  </svg>
);

/* ---------- header login ---------- */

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

  const field =
    "h-8 w-full rounded-md border border-white/10 bg-white/[0.06] px-2.5 text-[13px] text-white outline-none placeholder:text-white/35 focus:border-rose-400/60 sm:w-[136px]";
  return (
    <form onSubmit={submit} className="w-full sm:w-auto">
      <div className="flex flex-wrap items-center gap-2 sm:flex-nowrap">
        <span className="hidden text-xs text-white/55 lg:inline">Member Login</span>
        <input type="email" aria-label="Email" autoComplete="email" placeholder="Email" value={email} onChange={(e) => setEmail(e.target.value)} className={field} />
        <input type="password" aria-label="Password" autoComplete="current-password" placeholder="Password" value={password} onChange={(e) => setPassword(e.target.value)} className={field} />
        <button type="submit" disabled={busy} className="h-8 rounded-md border border-white/10 bg-white/[0.08] px-3.5 text-[13px] font-semibold text-white transition hover:bg-white/15 disabled:opacity-60">
          {busy ? "…" : "Login"}
        </button>
        <Link href="/signup" className="h-8 rounded-md bg-[#e8334a] px-3.5 text-[13px] font-semibold leading-8 text-white shadow-[0_0_18px_rgba(232,51,74,.45)] transition hover:bg-[#f0445a]">
          Register
        </Link>
      </div>
      {error && <p className="mt-1 text-xs text-rose-300">{error}</p>}
    </form>
  );
}

/* ---------- page ---------- */

export default function Landing() {
  const router = useRouter();
  const { user, loading } = useAuth();
  const [stats, setStats] = useState<Stats | null>(null);
  const [open, setOpen] = useState<number | null>(0);

  useEffect(() => {
    if (!loading && user) router.replace(user.role === "admin" ? "/admin" : "/home");
  }, [loading, user, router]);

  useEffect(() => {
    api<Stats>("/api/public/stats").then(setStats).catch(() => {});
  }, []);

  return (
    <div className="min-h-screen overflow-x-hidden bg-[#0b0d14] text-white">
      {/* background: soft red/violet glow + faint grid */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="absolute -left-40 top-24 h-[520px] w-[520px] rounded-full bg-[#e8334a]/[0.13] blur-[130px]" />
        <div className="absolute -right-40 top-40 h-[460px] w-[460px] rounded-full bg-[#6d3df5]/[0.10] blur-[130px]" />
        <div
          className="absolute inset-0 opacity-[0.07]"
          style={{
            backgroundImage:
              "linear-gradient(rgba(255,255,255,.5) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,.5) 1px, transparent 1px)",
            backgroundSize: "48px 48px",
            maskImage: "radial-gradient(ellipse at 50% 30%, black 30%, transparent 75%)",
            WebkitMaskImage: "radial-gradient(ellipse at 50% 30%, black 30%, transparent 75%)",
          }}
        />
      </div>

      {/* header */}
      <header className="relative z-20 border-b border-white/[0.06] bg-[#0b0d14]/80 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-2.5 sm:py-3">
          <div className="flex items-center gap-4">
            <Link href="/" aria-label="FlyDollar home">
              <Logo size="sm" className="drop-shadow-[0_0_10px_rgba(232,51,74,.35)] sm:hidden" />
              <Logo size="md" className="hidden drop-shadow-[0_0_10px_rgba(232,51,74,.35)] sm:block" />
            </Link>
            <p className="hidden text-xs text-white/45 lg:block">Earn Rewards for Everyday Tasks</p>
          </div>
          {!loading && !user && (
            <>
              <div className="hidden md:block"><LoginBox /></div>
              <div className="flex gap-2 md:hidden">
                <Link href="/login" className="rounded-md border border-white/10 bg-white/[0.08] px-3 py-1.5 text-[13px] font-semibold">Login</Link>
                <Link href="/signup" className="rounded-md bg-[#e8334a] px-3 py-1.5 text-[13px] font-semibold shadow-[0_0_14px_rgba(232,51,74,.45)]">Register</Link>
              </div>
            </>
          )}
        </div>
        <nav className="border-t border-white/[0.06]">
          <div className="mx-auto flex max-w-6xl gap-1 overflow-x-auto px-4 py-1.5 [scrollbar-width:none] sm:py-2 [&::-webkit-scrollbar]:hidden">
            {NAV.map((n) => (
              <Link
                key={n.label}
                href={n.href}
                className={`whitespace-nowrap rounded-md px-2.5 py-1.5 text-[12.5px] font-medium transition sm:px-3 sm:text-[13px] ${
                  n.label === "Home" ? "bg-white/[0.09] text-white" : "text-white/60 hover:bg-white/[0.06] hover:text-white"
                }`}
              >
                {n.label}
              </Link>
            ))}
          </div>
        </nav>
      </header>

      <main className="relative z-10 mx-auto max-w-6xl px-4 pb-14 sm:pb-20">
        {/* hero */}
        <section className="grid items-center gap-6 py-8 sm:gap-10 sm:py-14 lg:grid-cols-[1.1fr_1fr] lg:py-20">
          <div>
            <span className="inline-flex items-center gap-2 rounded-full border border-emerald-400/25 bg-emerald-400/[0.08] px-3 py-1 text-xs font-medium text-emerald-300">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
              100% Free to Join · Fresh Tasks Every Day
            </span>
            <h1 className="mt-4 text-[34px] font-extrabold leading-[1.08] tracking-tight sm:mt-5 sm:text-5xl lg:text-[56px]">
              Earn <span className="text-[#ff3d57]">Cash &amp; Rewards</span>
              <br />
              Online
            </h1>
            <p className="mt-4 max-w-md text-[14px] leading-relaxed text-white/60 sm:mt-5 sm:text-[15px]">
              Complete quick write-and-draw tasks, build your Overall Score, and redeem $1 gift cards. Always 100% free to join.
            </p>
            <Link
              href="/signup"
              className="mt-6 flex w-full items-center justify-center gap-2 rounded-lg bg-[#e8334a] sm:mt-7 sm:inline-flex sm:w-auto px-6 py-3.5 text-[15px] font-bold text-white shadow-[0_0_30px_rgba(232,51,74,.45)] transition hover:bg-[#f0445a]"
            >
              Join Free Now
              <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M13 7l5 5m0 0l-5 5m5-5H6" />
              </svg>
            </Link>
            <p className="mt-3 flex items-center justify-center gap-1.5 text-xs text-white/45 sm:justify-start">
              <svg className="h-3.5 w-3.5 text-emerald-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
              </svg>
              Takes 30 seconds · No card needed
            </p>
          </div>

          {/* rewards card with floating art */}
          <div className="relative mx-auto w-full max-w-[420px] px-3 py-8 sm:px-0 sm:py-10">
            <Bill className="absolute -left-1 top-0 w-16 -rotate-12 sm:-left-6 sm:w-24 drop-shadow-xl" />
            <Coin className="absolute right-20 -top-1 w-7 sm:right-24 sm:-top-2 sm:w-9" />
            <GiftCard className="absolute -right-1 top-1 w-16 rotate-12 sm:-right-6 sm:w-24 drop-shadow-xl" />
            <Coin className="absolute -right-1 top-1/2 hidden w-7 sm:block sm:-right-4" />
            <Coin className="absolute -left-8 top-1/2 hidden w-6 opacity-80 sm:block" />
            <BankCard className="absolute -left-1 bottom-0 w-16 -rotate-[14deg] sm:-left-4 sm:w-24 drop-shadow-xl" tone="gold" />
            <BankCard className="absolute -right-1 bottom-2 w-16 rotate-[10deg] sm:-right-6 sm:w-24 drop-shadow-xl" tone="violet" />
            <Coin className="absolute bottom-[-10px] left-1/2 w-6 sm:bottom-[-14px] sm:w-8" />

            <div className="relative rounded-2xl border border-white/10 bg-[#161a26]/90 p-4 sm:p-5 shadow-[0_0_60px_rgba(232,51,74,.18)] backdrop-blur">
              <div className="mb-4 flex items-center justify-between">
                <span className="text-sm font-semibold text-white/85">How Rewards Work</span>
                <span className="rounded-full bg-emerald-400/15 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-300">Free</span>
              </div>
              <div className="grid grid-cols-2 gap-2 sm:gap-3">
                <Tile big="10 pts = $0.07" small="Convert anytime" />
                <Tile big="$1 Gift Cards" small="Every $1.00 earned" />
                <Tile big={stats ? money(stats.paidCents) : "—"} small="Paid out in gift cards" />
                <Tile big="Giveaways" small="& promocodes" />
              </div>
            </div>
          </div>
        </section>

        {/* live bar — real data only */}
        <section className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-white/[0.08] bg-white/[0.03] px-3 py-2.5 text-[12.5px] sm:gap-3 sm:px-4 sm:py-3 sm:text-[13px]">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#e8334a]/20 px-2.5 py-0.5 text-[11px] font-bold text-[#ff6b7e]">
              <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-[#ff3d57]" />
              LIVE
            </span>
            <span className="hidden text-white/45 sm:inline">Recent rewards:</span>
            {stats && stats.recent.length > 0 ? (
              stats.recent.map((r, i) => (
                <span key={i} className={`text-white/80 ${i > 0 ? "hidden sm:inline" : ""}`}>
                  {i > 0 && <span className="mr-3 text-white/25">·</span>}
                  {r.who} ({money(r.amountCents)} gift card, {ago(r.at)})
                </span>
              ))
            ) : (
              <span className="text-white/70">No gift cards sent yet — be one of the first.</span>
            )}
          </div>
          {stats && (
            <span className="hidden rounded-full border border-white/10 bg-white/[0.04] px-3 py-1 text-xs text-white/55 sm:inline">
              {stats.members.toLocaleString()} members · {stats.tasksDone.toLocaleString()} tasks completed
            </span>
          )}
        </section>

        {/* features */}
        <section className="mt-6 grid grid-cols-1 gap-3 sm:mt-8 sm:grid-cols-2 sm:gap-4 lg:grid-cols-4">
          {FEATURES.map((f) => (
            <div
              key={f.title}
              id={f.icon === "daily" ? "daily" : undefined}
              className={`flex scroll-mt-28 flex-col rounded-xl border bg-[#121621] p-4 transition hover:border-white/15 sm:p-5 ${f.primary ? "border-[#e8334a]/40" : "border-white/[0.08]"}`}
            >
              <div className="flex items-center gap-3 sm:block">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#e8334a]/15 text-[#ff5c71] sm:mb-4">
                  <Icon name={f.icon} />
                </div>
                <h2 className="text-[15px] font-bold">{f.title}</h2>
              </div>
              <p className="mt-2 flex-1 text-[13px] leading-relaxed text-white/50">{f.text}</p>
              <Link
                href={f.href}
                className={`mt-3 block rounded-md py-2 text-center text-[13px] font-semibold transition sm:mt-5 ${
                  f.primary
                    ? "bg-[#e8334a] text-white shadow-[0_0_20px_rgba(232,51,74,.35)] hover:bg-[#f0445a]"
                    : "border border-white/10 bg-white/[0.06] text-white/90 hover:bg-white/10"
                }`}
              >
                {f.cta}
              </Link>
            </div>
          ))}
        </section>

        {/* how it works */}
        <section id="how" className="mt-14 scroll-mt-28 text-center sm:mt-20">
          <h2 className="text-2xl font-bold">How It Works</h2>
          <p className="mt-1 text-[13px] text-white/45">Start earning in three simple steps</p>
          <div className="mt-6 grid grid-cols-1 items-stretch gap-0 sm:mt-8 md:grid-cols-[1fr_auto_1fr_auto_1fr] md:gap-4">
            {STEPS.map((s, i) => (
              <React.Fragment key={s.n}>
                <div className="rounded-xl border border-white/[0.08] bg-[#121621] p-4 text-left sm:p-5">
                  <div className="flex items-center gap-3 md:block">
                    <span className="shrink-0 rounded-full bg-[#e8334a]/15 px-2.5 py-1 text-[11px] font-bold tracking-wide text-[#ff6b7e]">STEP {s.n}</span>
                    <h3 className="text-[15px] font-bold md:mt-4">{s.title}</h3>
                  </div>
                  <p className="mt-1.5 text-[13px] leading-relaxed text-white/50">{s.text}</p>
                </div>
                {i < STEPS.length - 1 && (
                  <div className="mx-auto h-4 w-px border-l border-dashed border-[#ff5c71]/60 md:hidden" aria-hidden />
                )}
                {i < STEPS.length - 1 && (
                  <div className="hidden items-center text-[#ff5c71] md:flex" aria-hidden>
                    <svg className="h-4 w-10" viewBox="0 0 40 16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeDasharray="3 3">
                      <path d="M0 8h34" />
                      <path d="M30 3l6 5-6 5" strokeDasharray="0" />
                    </svg>
                  </div>
                )}
              </React.Fragment>
            ))}
          </div>
        </section>

        {/* FAQ */}
        <section id="faq" className="mx-auto mt-14 max-w-3xl scroll-mt-28 sm:mt-20">
          <h2 className="text-center text-2xl font-bold">FAQ</h2>
          <div className="mt-6 divide-y divide-white/[0.06] rounded-xl border border-white/[0.08] bg-[#121621]">
            {FAQ.map((f, i) => (
              <div key={f.q}>
                <button
                  onClick={() => setOpen(open === i ? null : i)}
                  className="flex w-full items-center justify-between gap-3 px-4 py-3.5 text-left text-[14px] font-semibold sm:px-5 sm:py-4"
                  aria-expanded={open === i}
                >
                  {f.q}
                  <span className={`text-[#ff5c71] transition ${open === i ? "rotate-45" : ""}`}>+</span>
                </button>
                {open === i && <p className="px-4 pb-4 sm:px-5 text-[13px] leading-relaxed text-white/55">{f.a}</p>}
              </div>
            ))}
          </div>
        </section>
      </main>

      <footer className="relative z-10 border-t border-white/[0.06] bg-black/30">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-3 px-4 py-6 text-xs text-white/40 sm:flex-row">
          <span>© {new Date().getFullYear()} FlyDollar. All rights reserved.</span>
          <div className="flex gap-4">
            <a href="#how" className="hover:text-white/70">How It Works</a>
            <a href="#faq" className="hover:text-white/70">FAQ</a>
            <Link href="/signup" className="hover:text-white/70">Join Free</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}

function Tile({ big, small }: { big: string; small: string }) {
  return (
    <div className="flex flex-col items-center justify-center rounded-lg border border-white/[0.08] bg-white/[0.04] px-2 py-3 text-center sm:px-3 sm:py-4">
      <span className="text-[14px] font-bold text-white sm:text-[15px]">{big}</span>
      <span className="mt-1 text-[11px] text-white/45">{small}</span>
    </div>
  );
}
