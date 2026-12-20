"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import AppShell from "@/components/AppShell";
import { useAuth } from "@/components/providers/AuthProvider";
import { api } from "@/lib/client";
import { closesIn, fmtPts } from "@/lib/format";
import { PASS_MARK } from "@/lib/score";
import type { Drawing } from "@/lib/drawing";
import DrawPad from "@/components/DrawPad";

type State = {
  task: { id: number; title: string; description: string; time_limit_seconds: number; expires_at: string | null };
  state: "open" | "in_progress" | "done" | "closed";
  offer: { id: number; status: string; deadline_at: string | null; score_pct: number | null } | null;
  suspended: boolean;
};
type Work = {
  offer: { id: number; deadline_at: string };
  task: { title: string; instructions: string; hasText: boolean; hasDrawing: boolean; textLimit: number };
};
type Done = { pct: number; correct: boolean; score: number; textPct: number | null; drawPct: number | null; onTime: boolean };

const fmt = (s: number) => `${Math.floor(s / 60)}:${String(Math.max(0, s) % 60).padStart(2, "0")}`;
const field =
  "w-full rounded-xl border border-transparent bg-black/[0.05] px-4 py-3 text-[15px] text-ink outline-none transition placeholder:text-gray-400 focus:border-gold/70 focus:ring-4 focus:ring-gold/10";

export default function TaskPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { refresh } = useAuth();
  const [data, setData] = useState<State | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState<Done | null>(null);
  const [now, setNow] = useState(Date.now());

  const load = useCallback(async () => {
    try {
      setData(await api<State>(`/api/tasks/${id}`));
    } catch (e) {
      setError((e as Error).message);
    }
  }, [id]);

  useEffect(() => {
    load();
    const c = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(c);
  }, [load]);

  const start = async () => {
    setBusy(true);
    setError("");
    try {
      await api(`/api/tasks/${id}/start`, { body: {} });
      await Promise.all([load(), refresh()]);
    } catch (e) {
      setError((e as Error).message);
      await load();
    } finally {
      setBusy(false);
    }
  };

  const closing = data ? closesIn(data.task.expires_at, now) : null;

  return (
    <AppShell backHref="/home" backLabel="Back to tasks">
      {error && <p className="mb-4 rounded-lg bg-red-500/15 px-3 py-2 text-sm text-red-700">{error}</p>}
      {!data ? (
        <p className="text-sm text-gray-500">Loading…</p>
      ) : done ? (
        <DoneCard done={done} title={data.task.title} onDone={() => { refresh(); router.push("/profile"); }} />
      ) : data.state === "in_progress" && data.offer ? (
        <Working
          offerId={data.offer.id}
          onDone={async (r) => { setDone(r); await refresh(); }}
          onEnded={() => { refresh(); router.push("/home"); }}
        />
      ) : data.state === "open" ? (
        <Card>
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-gold">Open task{closing ? ` · ${closing}` : ""}</p>
          <h1 className="mt-2 text-2xl font-bold text-ink">{data.task.title}</h1>
          {data.task.description && <p className="mt-2 text-sm text-gray-500">{data.task.description}</p>}
          <Facts t={data.task} />
          {data.suspended ? (
            <p className="mt-5 rounded-lg bg-red-500/15 px-3 py-2 text-sm text-red-700">
              Your account is suspended. Send an appeal from your profile.
            </p>
          ) : (
            <>
              <p className="mt-5 text-sm text-gray-500">
                Starting begins the timer right away and you get one submission. Each day with tasks you need at least
                2 correct (80%+) to keep your Account Score.
              </p>
              <button
                disabled={busy || closing === "Closed"}
                onClick={start}
                className="mt-6 w-full rounded-xl bg-gold py-3.5 text-[15px] font-semibold text-white shadow-[0_8px_24px_rgba(140,15,29,.25)] transition hover:bg-brand-700 disabled:opacity-60"
              >
                Start task
              </button>
            </>
          )}
        </Card>
      ) : (
        <Card>
          <div className="flex flex-col items-center py-6 text-center">
            <h1 className="text-xl font-bold text-ink">{data.task.title}</h1>
            <p className="mt-2 max-w-xs text-sm text-gray-500">
              {data.state === "done"
                ? data.offer?.status === "completed"
                  ? `You already did this task${data.offer.score_pct !== null ? ` — ${Math.round(data.offer.score_pct * 100)}%` : ""}.`
                  : "You started this task but didn't finish it."
                : "This task has closed."}
            </p>
          </div>
        </Card>
      )}
    </AppShell>
  );
}

function Card({ children, wide }: { children: React.ReactNode; wide?: boolean }) {
  return (
    <div className={`mx-auto ${wide ? "max-w-3xl" : "max-w-lg"} rounded-3xl border border-gray-100 bg-surface p-6 shadow-card sm:p-8`}>
      {children}
    </div>
  );
}

function Facts({ t }: { t: State["task"] }) {
  const items = [
    [fmt(t.time_limit_seconds), "time limit"],
    [`${Math.round(PASS_MARK * 100)}%+`, "to count as correct"],
  ];
  return (
    <div className="mt-6 grid w-full grid-cols-2 divide-x divide-black/10 rounded-xl bg-black/[0.03] py-3 text-center">
      {items.map(([v, l]) => (
        <div key={l}>
          <p className="text-lg font-bold text-ink">{v}</p>
          <p className="text-xs text-gray-500">{l}</p>
        </div>
      ))}
    </div>
  );
}

function DoneCard({ done, title, onDone }: { done: Done; title: string; onDone: () => void }) {
  return (
    <Card>
      <div className="text-center">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-emerald-500/20 text-2xl text-emerald-700">✓</div>
        <p className="mt-4 text-xs font-semibold uppercase tracking-[0.14em] text-gold">Task complete</p>
        <h1 className="mt-2 text-xl font-bold text-ink">{title}</h1>
        <p className={`mt-4 text-2xl font-bold ${done.correct ? "text-emerald-700" : "text-red-700"}`}>
          {Math.round(done.pct * 100)}% · {done.correct ? "Correct" : "Error"}
        </p>
        <div className="mt-3 flex justify-center gap-4 text-xs text-gray-500">
          {done.textPct !== null && <span>Text match {Math.round(done.textPct * 100)}%</span>}
          {done.drawPct !== null && <span>Drawing match {Math.round(done.drawPct * 100)}%</span>}
          {!done.onTime && <span>−10% late</span>}
        </div>
        <p className="mt-2 text-sm text-gray-500">Your Overall Score is now {fmtPts(done.score)}</p>
        <button
          onClick={onDone}
          className="mt-6 w-full rounded-xl bg-gold py-3.5 text-[15px] font-semibold text-white transition hover:bg-brand-700"
        >
          Back to my profile
        </button>
      </div>
    </Card>
  );
}

function Working({ offerId, onDone, onEnded }: { offerId: number; onDone: (r: Done) => void; onEnded: () => void }) {
  const [w, setW] = useState<Work | null>(null);
  const [err, setErr] = useState("");
  const [left, setLeft] = useState(0);
  const [deadline, setDeadline] = useState(0);
  const [text, setText] = useState("");
  const [drawing, setDrawing] = useState<Drawing>([]);
  const [submitErr, setSubmitErr] = useState("");
  const [busy, setBusy] = useState(false);
  const ended = useRef(false);

  useEffect(() => {
    api<Work>(`/api/offers/${offerId}`)
      .then((d) => {
        setW(d);
        setDeadline(new Date(d.offer.deadline_at).getTime());
      })
      .catch((e) => setErr(e.message));
  }, [offerId]);

  // Countdown; when time is up the task ends.
  useEffect(() => {
    if (!deadline) return;
    const tick = () => {
      const s = Math.ceil((deadline - Date.now()) / 1000);
      setLeft(s);
      if (s <= 0 && !ended.current) {
        ended.current = true;
        alert("Time is up. This task has ended.");
        onEnded();
      }
    };
    tick();
    const t = setInterval(tick, 500);
    return () => clearInterval(t);
  }, [deadline, onEnded]);

  if (err) return <Card><p className="text-sm text-red-700">{err}</p></Card>;
  if (!w) return <p className="text-sm text-gray-500">Loading…</p>;
  const t = w.task;

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!confirm("Submit now? You get one submission for this task.")) return;
    setSubmitErr("");
    setBusy(true);
    try {
      ended.current = true;
      onDone(await api<Done>(`/api/offers/${offerId}/submit`, { body: { text, drawing } }));
    } catch (e2) {
      ended.current = false;
      setSubmitErr((e2 as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const quit = async () => {
    if (!confirm("Leave this task? It will count as not completed.")) return;
    ended.current = true;
    await api(`/api/offers/${offerId}/quit`, { body: {} }).catch(() => {});
    onEnded();
  };

  const ready = (!t.hasText || text.trim()) && (!t.hasDrawing || drawing.length > 0);

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <div className="flex items-center justify-between text-sm">
        <span className="font-medium text-gray-500">{t.title}</span>
        <span className={`rounded-full px-3 py-1 font-semibold tabular-nums ${left <= 30 ? "bg-red-500/15 text-red-700" : "bg-black/[0.05] text-ink"}`}>
          {fmt(left)}
        </span>
      </div>

      <Card wide>
        <h2 className="text-lg font-bold text-ink">Instructions</h2>
        <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-gray-600">{t.instructions}</p>
        <p className="mt-3 text-xs text-gray-400">
          Your answer is compared with the admin&apos;s. {Math.round(PASS_MARK * 100)}% match or more counts as correct.
          {t.hasText && t.hasDrawing && " The text and the drawing count equally."}
          {t.hasDrawing && " The drawing is compared by shape, so where you draw it in the box and how big doesn't matter."}
        </p>
      </Card>

      <Card wide>
        <form onSubmit={submit} className="space-y-5">
          {t.hasText && (
            <label className="block">
              <span className="text-sm font-medium text-ink">Your text</span>
              <textarea
                className={`${field} mt-1.5 min-h-[180px] leading-relaxed`}
                maxLength={t.textLimit}
                value={text}
                onChange={(e) => setText(e.target.value)}
                placeholder="Write your paragraphs here…"
              />
              <span className="mt-1 block text-right text-xs text-gray-400">{text.length}/{t.textLimit}</span>
            </label>
          )}
          {t.hasDrawing && (
            <div>
              <span className="text-sm font-medium text-ink">Your drawing</span>
              <DrawPad value={drawing} onChange={setDrawing} className="mt-1.5" />
            </div>
          )}
          {submitErr && <p className="rounded-lg bg-red-500/15 px-3 py-2 text-sm text-red-700">{submitErr}</p>}
          <button
            disabled={!ready || busy}
            className="w-full rounded-xl bg-gold py-3.5 text-[15px] font-semibold text-white transition hover:bg-brand-700 disabled:opacity-40"
          >
            Submit
          </button>
        </form>
      </Card>

      <button onClick={quit} className="mx-auto block text-xs text-gray-500 underline-offset-2 hover:text-ink hover:underline">
        Leave task
      </button>
    </div>
  );
}
