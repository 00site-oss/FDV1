"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import SiteShell from "./SiteShell";
import { useAuth } from "./providers/AuthProvider";
import { useStats, usd } from "./useStats";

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

const Tick = () => (
  <svg viewBox="0 0 20 20" className="mt-[2px] h-[17px] w-[17px] shrink-0" aria-hidden>
    <circle cx="10" cy="10" r="10" fill="#3fae49" />
    <circle cx="10" cy="10" r="9" fill="url(#tk)" />
    <defs><linearGradient id="tk" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#6fd36f" /><stop offset="1" stopColor="#2f9a3a" /></linearGradient></defs>
    <path d="M5.6 10.3l2.9 2.9 5.9-6.1" stroke="#fff" strokeWidth="2.2" fill="none" strokeLinecap="round" strokeLinejoin="round" />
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
      <section className="fd-hero relative mt-3 overflow-hidden rounded-2xl border border-white/15 px-5 pb-7 pt-14 shadow-[0_10px_40px_rgba(0,0,0,.5),inset_0_1px_0_rgba(255,255,255,.12)] sm:px-8 sm:pb-8 sm:pt-16">
        {/* soft light streak across the panel */}
        <div className="pointer-events-none absolute -right-24 -top-24 h-[420px] w-[420px] rounded-full bg-[#2bb3ba]/20 blur-[90px]" aria-hidden />
        <div className="pointer-events-none absolute -bottom-32 -left-24 h-[380px] w-[380px] rounded-full bg-[#c0283a]/25 blur-[90px]" aria-hidden />
        <span className="fd-ribbon absolute left-0 top-4 py-1.5 pl-5 pr-8 text-[13px] font-extrabold uppercase tracking-wide shadow-[0_2px_4px_rgba(0,0,0,.35)] sm:text-[14px]">
          Get Paid Today!
        </span>

        <div className="relative grid items-center gap-4 md:grid-cols-[1.3fr_1fr] md:gap-2">
          <div>
            <h1 className="text-[30px] font-extrabold leading-[1.08] tracking-tight text-ink sm:text-[40px]" style={{ textShadow: "0 2px 4px rgba(0,0,0,.45)" }}>
              Get Paid to Take{" "}
              <span className="bg-gradient-to-r from-[#ff6b6b] to-[#ffb36b] bg-clip-text text-transparent" style={{ textShadow: "none" }}>Surveys</span>
              {" "}&amp; Complete Easy{" "}
              <span className="bg-gradient-to-r from-[#4fe0e6] to-[#b8f2f4] bg-clip-text text-transparent" style={{ textShadow: "none" }}>Offers!</span>
            </h1>
            <ul className="mt-5 space-y-2">
              {POINTS.map((p) => (
                <li key={p} className="flex gap-2.5 text-[15px] leading-snug text-ink/90">
                  <Tick />
                  {p}
                </li>
              ))}
            </ul>
            <div className="mt-6 flex flex-col items-stretch gap-3 sm:flex-row sm:items-center">
              <Link href="/signup" className="fd-cta inline-flex flex-col items-center whitespace-nowrap rounded-lg px-6 py-3 text-center">
                <span className="text-[15px] font-extrabold uppercase tracking-wide sm:text-[17px]" style={{ textShadow: "0 1px 1px rgba(0,0,0,.35)" }}>
                  Create Your Free Account →
                </span>
                <span className="text-[12px] text-white/85">Takes under 60 seconds • Join 100% Free</span>
              </Link>
              <Link href="/login" className="text-center text-[14px] font-semibold text-brand-300 hover:text-ink sm:text-left">
                Already a member? Log in
              </Link>
            </div>
            <HeroStats />
          </div>

          <div className="relative mx-auto w-full max-w-[460px] md:max-w-none">
            {/* glow behind the cards: red on the left, teal on the right */}
            <div className="absolute inset-[18%] rounded-full bg-[radial-gradient(circle_at_30%_50%,rgba(230,60,70,.45),transparent_60%),radial-gradient(circle_at_70%_45%,rgba(60,200,207,.45),transparent_60%)] blur-2xl" aria-hidden />
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/hero-cards.jpg"
              alt="FlyDollar cards"
              width={1109}
              height={896}
              className="fd-float relative w-full select-none md:scale-[1.12]"
              style={{
                mixBlendMode: "lighten",
                WebkitMaskImage: "radial-gradient(ellipse 66% 64% at 50% 52%, #000 58%, transparent 100%)",
                maskImage: "radial-gradient(ellipse 66% 64% at 50% 52%, #000 58%, transparent 100%)",
              }}
              draggable={false}
            />
          </div>
        </div>
      </section>

      {/* feature boxes */}
      <section id="rewards" className="mt-5 grid scroll-mt-4 gap-4 md:grid-cols-3">
        <Feature icon={<Clipboard />} title="Take Surveys" text="Share your opinion and earn points for every completed survey." />
        <Feature icon={<Gift />} title="Complete Offers" text="Earn points trying new apps and games and finishing quick tasks." />
        <Feature icon={<Wallet />} title="Cash Out" text="1,000 points = $1. Cash out as soon as you reach 1,000 points." />
      </section>

      {/* how it works */}
      <section id="how" className="mt-8 scroll-mt-4">
        <h2 className="border-b border-white/10 pb-2 text-[20px] font-bold text-ink">How It Works</h2>
        <div className="mt-4 grid items-center gap-4 md:grid-cols-[1fr_auto_1fr_auto_1fr]">
          {STEPS.map((s, i) => (
            <React.Fragment key={s.n}>
              <div className="flex items-center gap-3">
                <span className="fd-step flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-[20px] font-bold text-ink">{s.n}</span>
                <div>
                  <h3 className="text-[15px] font-bold text-ink">{s.n}. {s.title}</h3>
                  <p className="text-[13px] leading-snug text-gray-600">{s.text}</p>
                </div>
              </div>
              {i < STEPS.length - 1 && (
                <svg viewBox="0 0 24 48" className="hidden h-12 w-6 text-ink/20 md:block" aria-hidden>
                  <path d="M2 2l18 22L2 46" stroke="currentColor" strokeWidth="6" fill="none" strokeLinejoin="round" />
                </svg>
              )}
            </React.Fragment>
          ))}
        </div>
      </section>

      {/* FAQ */}
      <section id="faq" className="mt-9 scroll-mt-4">
        <h2 className="border-b border-white/10 pb-2 text-[20px] font-bold text-ink">Frequently Asked Questions</h2>
        <div className="mt-4 divide-y divide-white/10 overflow-hidden rounded-lg border border-white/10 fd-cardbody">
          {FAQ.map((f, i) => (
            <div key={f.q}>
              <button
                onClick={() => setOpen(open === i ? null : i)}
                className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left text-[14.5px] font-semibold text-ink hover:bg-white/5"
                aria-expanded={open === i}
              >
                {f.q}
                <span className="text-[18px] leading-none text-[#f5b82e]">{open === i ? "−" : "+"}</span>
              </button>
              {open === i && <p className="px-4 pb-3 text-[13.5px] leading-relaxed text-gray-600">{f.a}</p>}
            </div>
          ))}
        </div>
      </section>
    </SiteShell>
  );
}

function Feature({ icon, title, text }: { icon: React.ReactNode; title: string; text: string }) {
  return (
    <Link href="/signup" className="block overflow-hidden rounded-lg border border-white/10 shadow-[0_4px_14px_rgba(0,0,0,.4)] transition hover:border-white/25">
      <div className="fd-cardtop border-b border-black/40 px-3 py-2 text-[15px] font-bold text-ink">{title}</div>
      <div className="fd-cardbody flex items-center gap-3 px-3 py-3">
        {icon}
        <p className="text-[13px] leading-snug text-gray-700">{text}</p>
      </div>
    </Link>
  );
}

/** Live numbers under the call to action (real data from /api/public/stats). */
function HeroStats() {
  const s = useStats();
  if (!s) return null;
  const items = [
    { k: "Members", v: s.members.toLocaleString() },
    { k: "Paid out", v: usd(s.paidCents) },
    { k: "Offers completed", v: s.offersDone.toLocaleString() },
  ];
  return (
    <dl className="mt-6 grid max-w-[460px] grid-cols-3 divide-x divide-white/10 overflow-hidden rounded-lg border border-white/10 bg-white/[0.04]">
      {items.map((i) => (
        <div key={i.k} className="px-3 py-2 text-center">
          <dd className="text-[17px] font-extrabold text-ink">{i.v}</dd>
          <dt className="text-[11px] uppercase tracking-wide text-gray-500">{i.k}</dt>
        </div>
      ))}
    </dl>
  );
}
