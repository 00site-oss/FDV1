"use client";

import React, { useEffect, useId, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import Shell from "./Shell";
import { useAuth } from "./providers/AuthProvider";
import { api } from "@/lib/client";
import { QuizResultWindow, QuizWindow, type Quiz, type QuizResult } from "./SignupQuiz";

type Mode = "login" | "signup";
type Reply = {
  role?: string; quiz?: Quiz; changed?: boolean; lockedUntil?: string | null;
  passed?: QuizResult & { points: number }; failed?: QuizResult & { need: number };
};

/** "11 h 59 min" until a moment; "" once it has passed. */
function timeLeft(until: string | null, now: number) {
  const min = until ? Math.ceil((Date.parse(until) - now) / 60000) : 0;
  return min <= 0 ? "" : min < 60 ? `${min} min` : `${Math.floor(min / 60)} h${min % 60 ? ` ${min % 60} min` : ""}`;
}

/** Log in and sign up pages: a small box in the middle. Signing up asks one thing at a time. */
export default function AuthForm({ mode }: { mode: Mode }) {
  return (
    <Shell open quiet>
      <section className="fd-panel mx-auto my-4 w-full max-w-[360px] p-5 md:my-10"><AuthFields mode={mode} /></section>
    </Shell>
  );
}

const STEPS = ["What's your email?", "Pick a password", "What should we call you?"];

/** The form itself. Sends signed-in visitors to their own page. */
function AuthFields({ mode }: { mode: Mode }) {
  const router = useRouter();
  const { user, loading, refresh } = useAuth();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPw, setShowPw] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const id = useId();
  // sign-up quiz: what it takes, whether this visitor has to wait, the open questions and the result
  const [info, setInfo] = useState<{ count: number; need: number; points: number } | null>(null);
  const [locked, setLocked] = useState<string | null>(null);
  const [now, setNow] = useState(0);
  const [quiz, setQuiz] = useState<{ q: Quiz; note?: string; key: number } | null>(null);
  const [result, setResult] = useState<Pick<Reply, "passed" | "failed"> | null>(null);
  const wait = timeLeft(locked, now);
  const [step, setStep] = useState(0); // sign up: email, password, name
  const signup = mode === "signup";
  const last = !signup || step === STEPS.length - 1;
  const form = useRef<HTMLFormElement>(null);
  const moved = useRef(false); // don't take the focus when the page opens
  useEffect(() => { if (moved.current) form.current?.querySelector<HTMLInputElement>("[data-now] input")?.focus(); }, [step]);
  const go = (n: number) => { moved.current = true; setError(""); setStep(n); };

  useEffect(() => {
    if (mode !== "signup") return;
    setNow(Date.now());
    api<{ quiz: typeof info; lockedUntil: string | null }>("/api/auth/signup").then((d) => { setInfo(d.quiz); setLocked(d.lockedUntil); }).catch(() => {});
    const t = setInterval(() => setNow(Date.now()), 20000);
    return () => clearInterval(t);
  }, [mode]);

  useEffect(() => {
    if (!loading && user) router.replace(user.role === "admin" ? "/admin.cgi" : "/home.cgi");
  }, [loading, user, router]);

  const enter = async (role?: string) => { await refresh(); router.replace(role === "admin" ? "/admin.cgi" : "/home.cgi"); };

  /** Sends the form; with the quiz on, first without and then with the answers. */
  const send = async (answers?: Record<string, string>) => {
    setError("");
    setBusy(true);
    try {
      const r = await api<Reply>(`/api/auth/${mode}`, { body: { email, password, name, answers } });
      if (r.lockedUntil !== undefined) { setLocked(r.lockedUntil); setNow(Date.now()); }
      if (r.quiz) setQuiz({ q: r.quiz, key: Date.now(), note: r.changed ? "The questions were just updated. Please answer them again." : undefined });
      else if (r.passed || r.failed) { setQuiz(null); setResult({ passed: r.passed, failed: r.failed }); }
      else if (r.lockedUntil) setQuiz(null);
      else return await enter(r.role);
    } catch (err) {
      setError((err as Error).message);
    }
    setBusy(false);
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (signup) {
      if (step === 0 && !/^\S+@\S+\.\S+$/.test(email.trim())) return setError("Enter a valid email address.");
      if (step === 1 && password.length < 6) return setError("Use 6 characters or more.");
      if (!last) return go(step + 1);
    } else if (!email || !password) return setError("Please enter your email and password.");
    await send();
  };

  const field = "mt-1 h-11 w-full rounded-[8px] border border-field bg-deep px-3 text-[16px] font-normal text-ink outline-none focus:border-gold md:text-[14px]";
  // the other steps stay in the form, out of sight, so password managers save the email with the password
  const part = (n: number) => (signup && n !== step ? { hidden: true } : { "data-now": true });

  return (
    <>
      <h1 className="text-[20px] leading-tight text-[#9DB9FF]">{signup ? STEPS[step] : "Log in"}</h1>
      {signup && (
        <div className="mt-2 flex items-center gap-1.5">
          {STEPS.map((t, i) => <span key={t} aria-hidden className={`h-1 flex-1 rounded-full ${i <= step ? "bg-gold" : "bg-gray-300"}`} />)}
          <span className="ml-1.5 text-[12px] text-gray-500">Step {step + 1} of {STEPS.length}</span>
        </div>
      )}
      <form ref={form} onSubmit={submit} noValidate className="mt-4 space-y-3">
        <label className="block text-[13px] text-gray-600" {...part(0)}>
          Email
          <input type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} className={field} />
        </label>
        <div {...part(1)}>
          <label htmlFor={`${id}pw`} className="block text-[13px] text-gray-600">Password{signup && " (6 characters or more)"}</label>
          <div className="relative">
            <input id={`${id}pw`} type={showPw ? "text" : "password"} autoComplete={signup ? "new-password" : "current-password"} value={password} onChange={(e) => setPassword(e.target.value)} className={`${field} pr-16`} />
            <button type="button" onClick={() => setShowPw((v) => !v)} className="absolute bottom-0 right-0 h-11 px-3 text-[13px] font-semibold text-brand-400 hover:underline" aria-label={showPw ? "Hide password" : "Show password"}>
              {showPw ? "Hide" : "Show"}
            </button>
          </div>
        </div>
        {signup && (
          <label className="block text-[13px] text-gray-600" {...part(2)}>
            Name (optional)
            <input autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} className={field} />
          </label>
        )}
        {signup && last && (
          <p className="text-[12px] text-gray-500">
            {info && !wait && <>A short quiz comes next: {info.need} of {info.count} right{info.points > 0 && <> gets you {info.points.toLocaleString()} free points</>}. </>}
            By joining you confirm you&apos;re 18 or over and agree to the{" "}
            <Link href="/terms.cgi" className="underline hover:text-ink">Terms</Link> and{" "}
            <Link href="/privacy.cgi" className="underline hover:text-ink">Privacy Policy</Link>.
          </p>
        )}
        {wait && <p role="status" className="text-[13px] text-amber-300">You didn&apos;t pass the welcome quiz. You can sign up again in {wait}.</p>}
        {error && !quiz && (
          <p role="alert" className="text-[13px] text-red-300">{error} {signup && step > 0 && /email/i.test(error) && <button type="button" onClick={() => go(0)} className="font-semibold underline">Change email</button>}</p>
        )}
        <div className="flex gap-2 pt-1">
          {signup && step > 0 && <button type="button" onClick={() => go(step - 1)} className="rounded-full px-4 py-2.5 font-semibold text-gray-600 hover:text-ink">Back</button>}
          <button type="submit" disabled={busy || !!wait} className="fd-btn flex-1 py-2.5 text-[15px] disabled:opacity-60">
            {busy ? "Please wait…" : !signup ? "Log in" : last ? "Create account" : "Next"}
          </button>
        </div>
      </form>
      <p className="mt-4 text-center text-[13px] text-gray-600">
        {signup ? "Already a member?" : "New here?"}{" "}
        <Link href={signup ? "/login.cgi" : "/signup.cgi"} className="font-semibold text-brand-400 hover:underline">{signup ? "Log in" : "Join free"}</Link>
      </p>
      {quiz && <QuizWindow key={quiz.key} quiz={quiz.q} note={quiz.note} error={error} busy={busy} onFinish={send} onClose={() => { setQuiz(null); setError(""); }} />}
      {result?.passed && <QuizResultWindow r={result.passed} passed points={result.passed.points} onDone={() => enter()} />}
      {result?.failed && <QuizResultWindow r={result.failed} passed={false} need={result.failed.need} wait={wait} onDone={() => setResult(null)} />}
    </>
  );
}
