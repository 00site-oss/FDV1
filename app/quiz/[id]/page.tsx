"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import AppShell from "@/components/AppShell";
import { StarIcon } from "@/components/Icons";
import { useAuth } from "@/components/providers/AuthProvider";
import { api } from "@/lib/client";
import { fmtPts } from "@/lib/format";
import { payoutFor } from "@/lib/rating";

type State = {
  quiz: { id: number; title: string; description: string; reward_points: string; time_limit_seconds: number; question_count: number };
  state: "waiting" | "offered" | "in_progress";
  offer: { id: number; status: string; deadline_at: string | null } | null;
  pay: Pay;
  last: { status: string; score: number | null; total: number | null; stars: string | null; on_time: boolean | null } | null;
};
type Pay = { rank: string; multiplier: number; bonus: number; events: { id: number; label: string; amount: number }[] };
type Question = { id: number; prompt: string; options: string[] };
type Result = { score: number; total: number; stars: number; onTime: boolean; reward: number; base: number; multiplier: number; rank: string; bonus: number };

const fmt = (s: number) => `${Math.floor(s / 60)}:${String(Math.max(0, s) % 60).padStart(2, "0")}`;

export default function QuizPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { refresh } = useAuth();
  const [data, setData] = useState<State | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<Result | null>(null);

  const load = useCallback(async () => {
    try {
      setData(await api<State>(`/api/quizzes/${id}`));
    } catch (e) {
      setError((e as Error).message);
    }
  }, [id]);

  // Poll while waiting for the admin to start the quiz.
  useEffect(() => {
    if (result) return;
    load();
    const t = setInterval(() => {
      if (!document.hidden) load();
    }, 4000);
    return () => clearInterval(t);
  }, [load, result]);

  const respond = async (action: "accept" | "decline") => {
    if (!data?.offer) return;
    setBusy(true);
    setError("");
    try {
      await api(`/api/offers/${data.offer.id}/respond`, { body: { action } });
      if (action === "decline") return router.push("/home");
      await load();
    } catch (e) {
      setError((e as Error).message);
      await load();
    } finally {
      setBusy(false);
    }
  };

  return (
    <AppShell backHref="/home" backLabel="Back to quizzes">
      {error && <p className="mb-4 rounded-lg bg-red-500/15 px-3 py-2 text-sm text-red-300">{error}</p>}
      {!data ? (
        <p className="text-sm text-gray-500">Loading…</p>
      ) : result ? (
        <ResultCard result={result} title={data.quiz.title} onDone={() => { refresh(); router.push("/profile"); }} />
      ) : data.state === "in_progress" && data.offer ? (
        <Taking
          offerId={data.offer.id}
          title={data.quiz.title}
          onDone={async (r) => { setResult(r); await refresh(); }}
          onQuit={() => { refresh(); router.push("/home"); }}
        />
      ) : data.state === "offered" ? (
        <Card>
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-gold">New quiz offer</p>
          <h1 className="mt-2 text-2xl font-bold text-ink">{data.quiz.title}</h1>
          {data.quiz.description && <p className="mt-2 text-sm text-gray-500">{data.quiz.description}</p>}
          <Facts q={data.quiz} pay={data.pay} />
          <Breakdown q={data.quiz} pay={data.pay} />
          <p className="mt-5 text-sm text-gray-500">
            Accepting starts the timer right away. Leaving after you accept lowers your completion rate.
          </p>
          <div className="mt-6 grid grid-cols-2 gap-3">
            <button
              disabled={busy}
              onClick={() => respond("decline")}
              className="rounded-xl border border-gray-300 py-3.5 text-[15px] font-semibold text-ink transition hover:bg-white/5 disabled:opacity-60"
            >
              Decline
            </button>
            <button
              disabled={busy}
              onClick={() => respond("accept")}
              className="rounded-xl bg-gold py-3.5 text-[15px] font-semibold text-bg shadow-[0_8px_24px_rgba(212,175,97,.22)] transition hover:bg-brand-700 disabled:opacity-60"
            >
              Accept
            </button>
          </div>
        </Card>
      ) : (
        <Card>
          <div className="flex flex-col items-center py-6 text-center">
            <div className="relative mb-6 flex h-16 w-16 items-center justify-center">
              <span className="absolute inset-0 animate-ping rounded-full bg-gold/20" />
              <span className="h-4 w-4 rounded-full bg-gold" />
            </div>
            <h1 className="text-xl font-bold text-ink">Waiting for the quiz to start</h1>
            <p className="mt-2 max-w-xs text-sm text-gray-500">
              “{data.quiz.title}” will appear here as an offer as soon as the admin starts it. Keep this page open.
            </p>
            <Facts q={data.quiz} pay={data.pay} />
          </div>
          {data.last && <LastAttempt last={data.last} />}
        </Card>
      )}
    </AppShell>
  );
}

function Card({ children }: { children: React.ReactNode }) {
  return (
    <div className="mx-auto max-w-lg rounded-3xl border border-gray-100 bg-surface p-6 shadow-card sm:p-8">
      {children}
    </div>
  );
}

function Breakdown({ q, pay }: { q: State["quiz"]; pay: Pay }) {
  return (
    <p className="mt-3 text-center text-xs text-gray-500">
      {fmtPts(q.reward_points)} base × {pay.multiplier} ({pay.rank})
      {pay.bonus > 0 && ` + ${fmtPts(pay.bonus)} bonus`}
    </p>
  );
}

function Facts({ q, pay }: { q: State["quiz"]; pay: Pay }) {
  const items = [
    [String(q.question_count), "questions"],
    [fmt(q.time_limit_seconds), "time limit"],
    [`+${fmtPts(payoutFor(Number(q.reward_points), pay.multiplier, pay.bonus))}`, "points"],
  ];
  return (
    <div className="mt-6 grid w-full grid-cols-3 divide-x divide-white/10 rounded-xl bg-white/[0.04] py-3 text-center">
      {items.map(([v, l]) => (
        <div key={l}>
          <p className="text-lg font-bold text-ink">{v}</p>
          <p className="text-xs text-gray-500">{l}</p>
        </div>
      ))}
    </div>
  );
}

function LastAttempt({ last }: { last: NonNullable<State["last"]> }) {
  const text =
    last.status === "completed"
      ? `Last attempt: ${last.score}/${last.total} · ${Number(last.stars)} ★`
      : last.status === "declined"
      ? "You declined the last offer."
      : "You didn't finish the last attempt.";
  return <p className="border-t border-white/10 pt-4 text-center text-xs text-gray-500">{text}</p>;
}

function ResultCard({ result, title, onDone }: { result: Result; title: string; onDone: () => void }) {
  return (
    <Card>
      <div className="text-center">
        <p className="text-xs font-semibold uppercase tracking-[0.14em] text-gold">Quiz complete</p>
        <h1 className="mt-2 text-xl font-bold text-ink">{title}</h1>
        <p className="mt-6 text-5xl font-bold text-ink">
          {result.score}
          <span className="text-2xl text-gray-500"> / {result.total}</span>
        </p>
        <div className="mt-3 flex justify-center gap-1 text-gold">
          {[1, 2, 3, 4, 5].map((n) => (
            <StarIcon key={n} className={`h-6 w-6 ${n <= Math.round(result.stars) ? "" : "opacity-20"}`} />
          ))}
        </div>
        <p className="mt-2 text-sm text-gray-500">
          {Number(result.stars)} ★ rating · {result.onTime ? "finished on time" : "finished after the time limit"}
        </p>
        <p className="mt-4 text-sm font-semibold text-gold">+{fmtPts(result.reward)} points earned</p>
        <p className="mt-1 text-xs text-gray-500">
          {fmtPts(result.base)} base × {result.multiplier} ({result.rank})
          {result.bonus > 0 && ` + ${fmtPts(result.bonus)} bonus`}
        </p>
        <button
          onClick={onDone}
          className="mt-6 w-full rounded-xl bg-gold py-3.5 text-[15px] font-semibold text-bg transition hover:bg-brand-700"
        >
          View my rating
        </button>
      </div>
    </Card>
  );
}

function Taking({
  offerId, title, onDone, onQuit,
}: { offerId: number; title: string; onDone: (r: Result) => void; onQuit: () => void }) {
  const [qs, setQs] = useState<Question[] | null>(null);
  const [deadline, setDeadline] = useState(0);
  const [i, setI] = useState(0);
  const [answers, setAnswers] = useState<(number | null)[]>([]);
  const [left, setLeft] = useState(0);
  const [err, setErr] = useState("");
  const sent = useRef(false);
  const answersRef = useRef<(number | null)[]>([]);
  answersRef.current = answers;

  useEffect(() => {
    api<{ offer: { deadline_at: string }; questions: Question[] }>(`/api/offers/${offerId}`)
      .then((d) => {
        setQs(d.questions);
        setAnswers(d.questions.map(() => null));
        setDeadline(new Date(d.offer.deadline_at).getTime());
      })
      .catch((e) => setErr(e.message));
  }, [offerId]);

  const submit = useCallback(async () => {
    if (sent.current) return;
    sent.current = true;
    try {
      onDone(await api<Result>(`/api/offers/${offerId}/submit`, { body: { answers: answersRef.current } }));
    } catch (e) {
      sent.current = false;
      setErr((e as Error).message);
    }
  }, [offerId, onDone]);

  useEffect(() => {
    if (!deadline) return;
    const tick = () => {
      const s = Math.ceil((deadline - Date.now()) / 1000);
      setLeft(s);
      if (s <= 0) submit(); // time's up: send what we have
    };
    tick();
    const t = setInterval(tick, 500);
    return () => clearInterval(t);
  }, [deadline, submit]);

  const quit = async () => {
    if (!confirm("Leave this quiz? It will count as not completed.")) return;
    sent.current = true;
    await api(`/api/offers/${offerId}/quit`, { body: {} }).catch(() => {});
    onQuit();
  };

  if (err) return <p className="rounded-lg bg-red-500/15 px-3 py-2 text-sm text-red-300">{err}</p>;
  if (!qs) return <p className="text-sm text-gray-500">Loading…</p>;
  const q = qs[i];
  const last = i === qs.length - 1;

  return (
    <div className="mx-auto max-w-lg">
      <div className="mb-3 flex items-center justify-between text-sm">
        <span className="font-medium text-gray-500">{title}</span>
        <span className={`rounded-full px-3 py-1 font-semibold tabular-nums ${left <= 30 ? "bg-red-500/15 text-red-300" : "bg-white/[0.06] text-ink"}`}>
          {fmt(left)}
        </span>
      </div>
      <div className="mb-5 h-1.5 overflow-hidden rounded-full bg-white/10">
        <div className="h-full rounded-full bg-gold transition-all" style={{ width: `${((i + 1) / qs.length) * 100}%` }} />
      </div>
      <Card>
        <p className="text-xs font-medium uppercase tracking-[0.14em] text-gray-500">Question {i + 1} of {qs.length}</p>
        <h2 className="mt-2 text-lg font-semibold text-ink">{q.prompt}</h2>
        <div className="mt-5 space-y-2.5">
          {q.options.map((o, n) => {
            const on = answers[i] === n;
            return (
              <button
                key={n}
                onClick={() => setAnswers((a) => a.map((v, k) => (k === i ? n : v)))}
                className={`flex w-full items-center gap-3 rounded-xl border px-4 py-3.5 text-left text-[15px] transition ${
                  on ? "border-gold bg-gold/10 text-ink" : "border-gray-200 text-gray-600 hover:border-gold/40"
                }`}
              >
                <span className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border ${on ? "border-gold bg-gold" : "border-gray-300"}`}>
                  {on && <span className="h-2 w-2 rounded-full bg-bg" />}
                </span>
                {o}
              </button>
            );
          })}
        </div>
        <div className="mt-6 flex items-center justify-between gap-3">
          <button onClick={() => setI((v) => v - 1)} disabled={i === 0} className="rounded-xl px-4 py-3 text-sm font-semibold text-gray-500 transition hover:text-ink disabled:opacity-30">
            Back
          </button>
          {last ? (
            <button onClick={submit} className="rounded-xl bg-gold px-6 py-3 text-sm font-semibold text-bg transition hover:bg-brand-700">
              Submit
            </button>
          ) : (
            <button onClick={() => setI((v) => v + 1)} className="rounded-xl bg-gold px-6 py-3 text-sm font-semibold text-bg transition hover:bg-brand-700">
              Next
            </button>
          )}
        </div>
      </Card>
      <button onClick={quit} className="mx-auto mt-5 block text-xs text-gray-500 underline-offset-2 hover:text-ink hover:underline">
        Leave quiz
      </button>
    </div>
  );
}
