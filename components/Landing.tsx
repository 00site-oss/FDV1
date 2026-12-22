"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import SiteShell from "./SiteShell";
import HeroArt from "./HeroArt";
import { useAuth } from "./providers/AuthProvider";

/* Content kept true to how FlyDollar actually works. */

const POINTS = [
  "Take paid surveys from trusted survey partners",
  "Complete offers — try apps, games and quick tasks",
  "Points are added automatically: 1,000 points = $1",
  "100% Free — No credit card required",
];

const STEPS = [
  { n: 1, title: "Join Free", text: "Create your free account in under a minute." },
  { n: 2, title: "Earn Points", text: "Take surveys and complete offers. Points arrive automatically when the partner confirms." },
  { n: 3, title: "Cash Out", text: "Once you have 1,000 points ($1), request a cash out from your account." },
];

const FAQ = [
  { q: "Is FlyDollar free?", a: "Yes. Joining, taking surveys and completing offers is free." },
  {
    q: "How do I earn points?",
    a: "Open a survey or offer wall from the Earn page and complete surveys, app installs, games or tasks. Each partner shows how many points you'll get before you start.",
  },
  {
    q: "What are points worth?",
    a: "1,000 points = $1.00. You can cash out once you have at least 1,000 points.",
  },
  {
    q: "When do points arrive?",
    a: "Automatically, as soon as the partner confirms you completed it — usually within minutes, sometimes longer. If a partner reverses an offer (for example for fraud or false answers), those points are taken back.",
  },
  {
    q: "How do I cash out?",
    a: "Go to Cash Out, choose one of the available options and enter where to send your payment. Requests are checked and paid by hand.",
  },
  {
    q: "Is there a chat?",
    a: "Yes. The members' chat unlocks once you've earned 500 points from surveys and offers.",
  },
];

/* ---- classic icons ---- */
const Clipboard = () => (
  <svg viewBox="0 0 48 48" className="h-12 w-12 shrink-0" aria-hidden>
    <rect x="9" y="7" width="28" height="36" rx="3" fill="#c99a5b" />
    <rect x="12" y="11" width="22" height="29" rx="1.5" fill="#fff" />
    <rect x="17" y="4" width="12" height="7" rx="2" fill="#7b8794" />
    {[17, 23, 29].map((y) => (
      <g key={y}>
        <rect x="15" y={y} width="3" height="3" rx=".5" fill="#2f6bc4" />
        <rect x="20" y={y + 0.5} width="11" height="2" rx="1" fill="#b8c2cf" />
      </g>
    ))}
    <path d="M27 36l5 5 11-12" stroke="#43a047" strokeWidth="4.5" fill="none" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);
const Gift = () => (
  <svg viewBox="0 0 48 48" className="h-12 w-12 shrink-0" aria-hidden>
    <rect x="7" y="19" width="34" height="23" rx="2" fill="#f6b73c" />
    <rect x="5" y="13" width="38" height="8" rx="2" fill="#f9c855" />
    <rect x="21" y="13" width="6" height="29" fill="#e2453b" />
    <path d="M24 13c-6-10-15-8-12-2 2 3 12 2 12 2zm0 0c6-10 15-8 12-2-2 3-12 2-12 2z" fill="#e2453b" />
  </svg>
);
const Wallet = () => (
  <svg viewBox="0 0 48 48" className="h-12 w-12 shrink-0" aria-hidden>
    <rect x="12" y="5" width="22" height="14" rx="1.5" fill="#5cb85c" transform="rotate(-12 23 12)" />
    <rect x="15" y="7" width="22" height="14" rx="1.5" fill="#7ccf7c" transform="rotate(6 26 14)" />
    <rect x="5" y="15" width="38" height="27" rx="4" fill="#a0673a" />
    <rect x="5" y="15" width="38" height="6" rx="3" fill="#b77a47" />
    <rect x="30" y="25" width="13" height="9" rx="3" fill="#8a5530" />
    <circle cx="35" cy="29.5" r="2" fill="#f2c46a" />
  </svg>
);
const Check = () => (
  <svg viewBox="0 0 20 20" className="mt-[3px] h-4 w-4 shrink-0 text-emerald-400" fill="currentColor" aria-hidden>
    <path d="M7.6 13.3L4.3 10l-1.4 1.4 4.7 4.7L17.4 6.3 16 4.9z" />
  </svg>
);

export default function Landing() {
  const router = useRouter();
  const { user, loading } = useAuth();
  const [open, setOpen] = useState<number | null>(0);

  useEffect(() => {
    if (!loading && user) router.replace(user.role === "admin" ? "/admin" : "/home");
  }, [loading, user, router]);

  return (
    <SiteShell flush>
      {/* hero */}
      <section className="fd-cream border-b border-white/10 px-4 py-6 sm:px-7 sm:py-7">
        <div className="grid items-center gap-6 md:grid-cols-[1fr_1fr]">
          <div className="overflow-hidden rounded-md border-[3px] border-white/15 bg-surface shadow-[0_0_30px_rgba(139,92,246,.25)]" style={{ aspectRatio: "440 / 300" }}>
            <HeroArt />
          </div>

          <div className="overflow-hidden rounded-md border border-white/10 bg-surface shadow-[0_2px_8px_rgba(0,0,0,.08)]">
            <div className="fd-cardhead border-b border-white/10 px-4 py-2.5">
              <h2 className="text-[18px] font-bold text-amber-300">Get Paid Today</h2>
            </div>
            <div className="px-5 pb-5 pt-4">
              <h1 className="text-[24px] font-bold leading-tight text-ink sm:text-[27px]">
                Get Paid to Take Surveys &amp; Complete Easy Offers
              </h1>
              <ul className="mt-3 space-y-1.5">
                {POINTS.map((p) => (
                  <li key={p} className="flex gap-2 text-[15px] text-gray-800">
                    <Check />
                    {p}
                  </li>
                ))}
              </ul>
              <Link
                href="/signup"
                className="fd-btn mt-5 flex w-full items-center justify-center gap-2 rounded-md px-5 py-3 text-[18px] font-bold sm:inline-flex sm:w-auto"
                style={{ textShadow: "0 1px 1px rgba(0,0,0,.25)" }}
              >
                Create Your Free Account <span aria-hidden>→</span>
              </Link>
              <p className="mt-2 text-center text-[13px] text-gray-600 sm:pl-4 sm:text-left">Takes under 60 seconds · Join 100% Free</p>
            </div>
          </div>
        </div>
      </section>

      {/* feature boxes */}
      <section id="rewards" className="scroll-mt-4 border-b border-white/10 bg-white/[0.03] px-4 py-6 sm:px-7">
        <div className="grid gap-4 md:grid-cols-3">
          <Feature icon={<Clipboard />} title="Take Surveys" text="Share your opinion and earn points for every completed survey." href="/signup" />
          <Feature icon={<Gift />} title="Complete Offers" text="Earn points trying new apps and games and finishing quick tasks." href="/signup" />
          <Feature icon={<Wallet />} title="Cash Out" text="1,000 points = $1. Cash out as soon as you reach 1,000 points." href="/signup" />
        </div>
      </section>

      {/* how it works */}
      <section id="how" className="scroll-mt-4 px-4 py-8 sm:px-7">
        <h2 className="text-[22px] font-bold text-ink">How It Works</h2>
        <div className="mt-4 grid gap-4 md:grid-cols-3">
          {STEPS.map((s) => (
            <div key={s.n} className="flex gap-3 rounded-md border border-white/10 bg-surface p-4 shadow-sm">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gradient-to-b from-brand-400 to-brand-600 text-[16px] font-bold text-white shadow">
                {s.n}
              </span>
              <div>
                <h3 className="text-[16px] font-bold text-brand-700">{s.title}</h3>
                <p className="mt-1 text-[14px] leading-snug text-gray-600">{s.text}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* FAQ */}
      <section id="faq" className="scroll-mt-4 px-4 pb-4 sm:px-7">
        <h2 className="text-[22px] font-bold text-ink">Frequently Asked Questions</h2>
        <div className="mt-4 divide-y divide-white/10 rounded-md border border-white/10 bg-surface">
          {FAQ.map((f, i) => (
            <div key={f.q}>
              <button
                onClick={() => setOpen(open === i ? null : i)}
                className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left text-[15px] font-semibold text-brand-700 hover:bg-white/5"
                aria-expanded={open === i}
              >
                {f.q}
                <span className="text-[18px] leading-none text-orange">{open === i ? "−" : "+"}</span>
              </button>
              {open === i && <p className="px-4 pb-3 text-[14px] leading-relaxed text-gray-700">{f.a}</p>}
            </div>
          ))}
        </div>
      </section>
    </SiteShell>
  );
}

function Feature({ icon, title, text, href }: { icon: React.ReactNode; title: string; text: string; href: string }) {
  return (
    <Link href={href} className="fd-box flex items-start gap-3 rounded-md border border-white/10 p-4 shadow-[0_1px_3px_rgba(31,52,94,.1)] transition hover:border-brand-400/60">
      {icon}
      <div>
        <h3 className="text-[18px] font-bold text-brand-300">{title}</h3>
        <p className="mt-0.5 text-[14px] leading-snug text-gray-700">{text}</p>
      </div>
    </Link>
  );
}
