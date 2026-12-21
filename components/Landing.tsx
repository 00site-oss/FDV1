"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import SiteShell from "./SiteShell";
import HeroArt from "./HeroArt";
import { useAuth } from "./providers/AuthProvider";

/* Content kept true to how FlyDollar actually works. */

const POINTS = [
  "Fresh write & draw tasks every day",
  "80%+ match counts as correct — about 6 points per perfect task",
  "Convert points to cash: 10 points = $0.07",
  "100% Free — No credit card required",
];

const STEPS = [
  { n: 1, title: "Join Free", text: "Create your free account in under a minute." },
  { n: 2, title: "Complete Tasks", text: "New tasks open for 1 hour. Write and sketch what's asked — get 2 correct on each task day." },
  { n: 3, title: "Get Rewarded", text: "Convert your score to cash and redeem $1 gift cards from your Wallet." },
];

const FAQ = [
  { q: "Is FlyDollar free?", a: "Yes. Joining and doing tasks is free." },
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
  <svg viewBox="0 0 20 20" className="mt-[3px] h-4 w-4 shrink-0 text-[#43a047]" fill="currentColor" aria-hidden>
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
      <section className="fd-cream border-b border-[#eadfc8] px-4 py-6 sm:px-7 sm:py-7">
        <div className="grid items-center gap-6 md:grid-cols-[1fr_1fr]">
          <div className="overflow-hidden border-[5px] border-white bg-white shadow-[0_2px_10px_rgba(0,0,0,.18)]" style={{ aspectRatio: "440 / 300" }}>
            <HeroArt />
          </div>

          <div className="overflow-hidden rounded-md border border-[#e3c995] bg-white shadow-[0_2px_8px_rgba(0,0,0,.08)]">
            <div className="fd-cardhead border-b border-[#e9d3a8] px-4 py-2.5">
              <h2 className="text-[18px] font-bold text-[#8a5a14]">Get Paid Today</h2>
            </div>
            <div className="px-5 pb-5 pt-4">
              <h1 className="text-[24px] font-bold leading-tight text-[#141c26] sm:text-[27px]">
                Get Paid to Complete Quick Write &amp; Draw Tasks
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
      <section id="rewards" className="scroll-mt-4 border-b border-[#d8e2ee] bg-[#f1f5fa] px-4 py-6 sm:px-7">
        <div className="grid gap-4 md:grid-cols-3">
          <Feature icon={<Clipboard />} title="Do Daily Tasks" text="Write and draw what's asked. Every correct task grows your Overall Score." href="/signup" />
          <Feature icon={<Gift />} title="Win Giveaways" text="Time-limited challenges and promocodes, paid from the reward fund." href="/signup" />
          <Feature icon={<Wallet />} title="Gift Card Rewards" text="Convert points to cash. Every $1.00 you earn unlocks a $1 gift card." href="/signup" />
        </div>
      </section>

      {/* how it works */}
      <section id="how" className="scroll-mt-4 px-4 py-8 sm:px-7">
        <h2 className="text-[22px] font-bold text-[#141c26]">How It Works</h2>
        <div className="mt-4 grid gap-4 md:grid-cols-3">
          {STEPS.map((s) => (
            <div key={s.n} className="flex gap-3 rounded-md border border-[#d3deec] bg-white p-4 shadow-sm">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gradient-to-b from-[#5a98e6] to-[#2a63b6] text-[16px] font-bold text-white shadow">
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
        <h2 className="text-[22px] font-bold text-[#141c26]">Frequently Asked Questions</h2>
        <div className="mt-4 divide-y divide-[#e1e8f1] rounded-md border border-[#d3deec] bg-white">
          {FAQ.map((f, i) => (
            <div key={f.q}>
              <button
                onClick={() => setOpen(open === i ? null : i)}
                className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left text-[15px] font-semibold text-brand-700 hover:bg-[#f5f8fc]"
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
    <Link href={href} className="fd-box flex items-start gap-3 rounded-md border border-[#cfdcec] p-4 shadow-[0_1px_3px_rgba(31,52,94,.1)] transition hover:border-[#9fbbe0]">
      {icon}
      <div>
        <h3 className="text-[18px] font-bold text-[#1d3d6b]">{title}</h3>
        <p className="mt-0.5 text-[14px] leading-snug text-gray-700">{text}</p>
      </div>
    </Link>
  );
}
