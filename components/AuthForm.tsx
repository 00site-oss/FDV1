"use client";

import React, { useEffect, useId, useState } from "react";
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

/** Log in and sign up pages. */
export default function AuthForm({ mode }: { mode: Mode }) {
  return (
    <Shell title={mode === "login" ? "Welcome back" : "Join free"} sub={mode === "login" ? "Log in to earn points and cash out." : "Take surveys, complete offers and cash out. No credit card needed."}>
      <div className="fd-card max-w-[460px] px-5 pb-6 pt-2 md:px-[26px]"><AuthFields mode={mode} /></div>
    </Shell>
  );
}

/** The form itself (also on the homepage, `short`: only what is needed). Sends signed-in visitors to their own page. */
export function AuthFields({ mode, short = false }: { mode: Mode; short?: boolean }) {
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
    if (!email || !password) return setError("Please enter your email and password.");
    await send();
  };

  const label = "block font-semibold";
  const field = "fd-field mt-1 h-[46px] w-full px-3 text-[16px] font-normal outline-none md:text-[16px]";

  return (
    <>
      <form onSubmit={submit} className="mt-4 space-y-3.5">
        {mode === "signup" && !short && (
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
            <button type="button" onClick={() => setShowPw((v) => !v)} className="absolute bottom-0 right-0 h-[46px] px-3.5 text-[14px] font-semibold text-link hover:underline" aria-label={showPw ? "Hide password" : "Show password"}>
              {showPw ? "Hide" : "Show"}
            </button>
          </div>
          {mode === "signup" && <p id={`${id}help`} className="mt-1 text-[13px] text-gray-500">6 characters or more.</p>}
        </div>
        {mode === "signup" && info && !wait && (
          <p className="text-[13px] text-gray-600">
            Next is a short quiz: {info.need} of {info.count} right and you&apos;re in{info.points > 0 && <>, with <b className="font-semibold text-good">{info.points.toLocaleString()} free points</b></>}.
          </p>
        )}
        {wait && <p role="status" className="bg-warn/10 px-3 py-2 text-warn">You didn&apos;t pass the welcome quiz. You can sign up again in {wait}.</p>}
        {error && !quiz && <p role="alert" className="rounded-lg bg-bad/10 px-3 py-2 text-bad">{error}</p>}
        <button type="submit" disabled={busy || !!wait} className="fd-btn w-full h-[50px] text-[17px] disabled:opacity-60">
          {wait ? `Locked for ${wait}` : busy ? "Please wait…" : mode === "login" ? "Log in" : "Sign up free"}
        </button>
        {mode === "signup" && (
          <p className="text-[13px] text-gray-600">
            By joining you confirm you&apos;re 18 or over and agree to the{" "}
            <Link href="/terms.cgi" className="text-gray-800 underline hover:text-ink">Terms of Service</Link> and{" "}
            <Link href="/privacy.cgi" className="text-gray-800 underline hover:text-ink">Privacy Policy</Link>.
          </p>
        )}
      </form>
      {!short && <p className="mt-4 text-gray-700">
        {mode === "login" ? "New here?" : "Already have an account?"}{" "}
        <Link href={mode === "login" ? "/signup.cgi" : "/login.cgi"} className="font-semibold text-link hover:underline">{mode === "login" ? "Join free" : "Log in"}</Link>
      </p>}
      {quiz && <QuizWindow key={quiz.key} quiz={quiz.q} note={quiz.note} error={error} busy={busy} onFinish={send} onClose={() => { setQuiz(null); setError(""); }} />}
      {result?.passed && <QuizResultWindow r={result.passed} passed points={result.passed.points} onDone={() => enter()} />}
      {result?.failed && <QuizResultWindow r={result.failed} passed={false} need={result.failed.need} wait={wait} onDone={() => setResult(null)} />}
    </>
  );
}
