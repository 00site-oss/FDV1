"use client";

import React, { useCallback, useEffect, useState } from "react";
import AppShell from "@/components/AppShell";
import { api } from "@/lib/client";
import { fmtPts } from "@/lib/format";

type AQuiz = {
  id: number; title: string; reward_points: string; time_limit_seconds: number; archived: boolean;
  question_count: number; pending: number; in_progress: number; completed: number;
};
type AOffer = {
  id: number; status: string; score: number | null; total: number | null; stars: string | null;
  on_time: boolean | null; flagged: boolean; email: string; title: string;
};
type AUser = { id: number; email: string; name: string | null; points: number; overall: number };
type ABonus = { id: number; label: string; amount: string; active: boolean };
type QDraft = { prompt: string; options: string[]; correctIndex: number };

const blankQ = (): QDraft => ({ prompt: "", options: ["", "", "", ""], correctIndex: 0 });
const input =
  "w-full rounded-xl border border-transparent bg-white/[0.06] px-4 py-3 text-[15px] text-ink outline-none transition placeholder:text-gray-400 focus:border-gold/70 focus:ring-4 focus:ring-gold/10";

export default function AdminPage() {
  const [tab, setTab] = useState<"quizzes" | "activity" | "users" | "bonuses">("quizzes");
  const [quizzes, setQuizzes] = useState<AQuiz[]>([]);
  const [offers, setOffers] = useState<AOffer[]>([]);
  const [users, setUsers] = useState<AUser[]>([]);
  const [bonuses, setBonuses] = useState<ABonus[]>([]);
  const [bLabel, setBLabel] = useState("");
  const [bAmount, setBAmount] = useState(5);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [creating, setCreating] = useState(false);

  const flash = (ok: boolean, text: string) => {
    setMsg({ ok, text });
    setTimeout(() => setMsg(null), 4000);
  };

  const load = useCallback(async () => {
    try {
      const [q, o, u, bo] = await Promise.all([
        api<{ quizzes: AQuiz[] }>("/api/admin/quizzes"),
        api<{ offers: AOffer[] }>("/api/admin/offers"),
        api<{ users: AUser[] }>("/api/admin/users"),
        api<{ bonuses: ABonus[] }>("/api/admin/bonuses"),
      ]);
      setBonuses(bo.bonuses);
      setQuizzes(q.quizzes);
      setOffers(o.offers);
      setUsers(u.users);
    } catch {
      /* guarded by AppShell */
    }
  }, []);

  useEffect(() => {
    load();
    const t = setInterval(load, 8000);
    return () => clearInterval(t);
  }, [load]);

  const act = async (fn: () => Promise<string>) => {
    try {
      flash(true, await fn());
      load();
    } catch (e) {
      flash(false, (e as Error).message);
    }
  };

  const initiate = (q: AQuiz) =>
    act(async () => {
      const r = await api<{ offered: number }>(`/api/admin/quizzes/${q.id}/initiate`, { body: {} });
      return r.offered ? `Offer sent to ${r.offered} user${r.offered === 1 ? "" : "s"}.` : "Everyone already has an open offer for this quiz.";
    });

  return (
    <AppShell admin title="Admin" subtitle="Create quizzes and start them for your users" right={<span className="rounded-full bg-gold/15 px-3 py-1.5 text-xs font-semibold text-gold">Admin</span>}>
      {msg && (
        <div className={`fixed left-1/2 top-20 z-50 -translate-x-1/2 rounded-xl px-4 py-3 text-sm font-medium shadow-lg ${msg.ok ? "bg-emerald-600 text-white" : "bg-red-600 text-white"}`}>
          {msg.text}
        </div>
      )}

      <div className="mb-5 flex gap-2">
        {(["quizzes", "activity", "users", "bonuses"] as const).map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={`rounded-full px-4 py-1.5 text-sm font-medium capitalize transition ${
              tab === t ? "bg-gold text-bg" : "border border-gray-200 text-gray-600 hover:border-gold/40"
            }`}
          >
            {t}
          </button>
        ))}
      </div>

      {tab === "quizzes" && (
        <>
          {creating ? (
            <Creator
              onCancel={() => setCreating(false)}
              onCreated={() => { setCreating(false); flash(true, "Quiz created."); load(); }}
            />
          ) : (
            <button onClick={() => setCreating(true)} className="mb-4 rounded-xl bg-gold px-5 py-3 text-sm font-semibold text-bg transition hover:bg-brand-700">
              + New quiz
            </button>
          )}
          <div className="grid gap-3 md:grid-cols-2">
            {quizzes.map((q) => (
              <div key={q.id} className={`rounded-2xl border border-gray-100 bg-surface p-4 shadow-card ${q.archived ? "opacity-50" : ""}`}>
                <div className="flex items-start justify-between gap-2">
                  <h3 className="text-base font-semibold text-ink">{q.title}</h3>
                  <span className="shrink-0 rounded-full bg-brand-50 px-2.5 py-1 text-xs font-semibold text-brand-700">{fmtPts(q.reward_points)} base pts</span>
                </div>
                <p className="mt-1 text-xs text-gray-500">
                  {q.question_count} questions · {Math.round(q.time_limit_seconds / 60 * 10) / 10} min
                </p>
                <p className="mt-3 text-xs text-gray-500">
                  {q.pending} waiting for reply · {q.in_progress} taking it · {q.completed} completed
                </p>
                <div className="mt-4 flex gap-2">
                  <button
                    disabled={q.archived}
                    onClick={() => initiate(q)}
                    className="flex-1 rounded-xl bg-gold py-2.5 text-sm font-semibold text-bg transition hover:bg-brand-700 disabled:opacity-40"
                  >
                    Initiate quiz
                  </button>
                  <button
                    onClick={() => act(async () => { await api(`/api/admin/quizzes/${q.id}/archive`, { body: { archived: !q.archived } }); return q.archived ? "Restored." : "Archived."; })}
                    className="rounded-xl border border-gray-200 px-4 py-2.5 text-sm text-gray-600 transition hover:border-gold/40"
                  >
                    {q.archived ? "Restore" : "Archive"}
                  </button>
                </div>
              </div>
            ))}
            {quizzes.length === 0 && !creating && <p className="text-sm text-gray-500">No quizzes yet. Create your first one.</p>}
          </div>
        </>
      )}

      {tab === "activity" && (
        <div className="overflow-x-auto rounded-2xl border border-gray-100 bg-surface">
          <table className="w-full min-w-[640px] text-left text-sm">
            <thead className="border-b border-white/10 text-xs uppercase tracking-wider text-gray-500">
              <tr><th className="px-4 py-3">User</th><th className="px-4 py-3">Quiz</th><th className="px-4 py-3">Status</th><th className="px-4 py-3">Score</th><th className="px-4 py-3">Stars</th><th className="px-4 py-3" /></tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {offers.map((o) => (
                <tr key={o.id}>
                  <td className="px-4 py-3 text-ink">{o.email}</td>
                  <td className="px-4 py-3 text-gray-600">{o.title}</td>
                  <td className="px-4 py-3 text-gray-600">{o.status.replace("_", " ")}{o.status === "completed" && !o.on_time ? " (late)" : ""}</td>
                  <td className="px-4 py-3 text-gray-600">{o.score !== null ? `${o.score}/${o.total}` : "—"}</td>
                  <td className="px-4 py-3 text-gold">{o.stars !== null ? `${Number(o.stars)} ★` : "—"}</td>
                  <td className="px-4 py-3 text-right">
                    {o.status === "completed" && (
                      <button
                        onClick={() => act(async () => { await api(`/api/admin/offers/${o.id}/flag`, { body: { flagged: !o.flagged } }); return o.flagged ? "Flag removed." : "Flagged as issue."; })}
                        className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${o.flagged ? "bg-red-500/20 text-red-300" : "border border-gray-200 text-gray-500 hover:border-gold/40"}`}
                      >
                        {o.flagged ? "Flagged" : "Flag issue"}
                      </button>
                    )}
                  </td>
                </tr>
              ))}
              {offers.length === 0 && <tr><td colSpan={6} className="px-4 py-6 text-center text-gray-500">Nothing yet.</td></tr>}
            </tbody>
          </table>
        </div>
      )}

      {tab === "bonuses" && (
        <div className="space-y-4">
          <div className="rounded-2xl border border-gold/30 bg-surface p-5">
            <h2 className="text-lg font-bold text-ink">New bonus event</h2>
            <p className="mt-1 text-xs text-gray-500">
              A fixed amount added to every quiz paid out while the event is on. It is not multiplied by rank.
            </p>
            <div className="mt-3 grid gap-3 sm:grid-cols-[1fr_140px_auto]">
              <input className={input} placeholder="Name, e.g. Weekend boost" value={bLabel} onChange={(e) => setBLabel(e.target.value)} />
              <input type="number" min={0.01} step={0.01} className={input} value={bAmount} onChange={(e) => setBAmount(Number(e.target.value))} />
              <button
                onClick={() => act(async () => { await api("/api/admin/bonuses", { body: { label: bLabel, amount: bAmount } }); setBLabel(""); return "Bonus event is live."; })}
                className="rounded-xl bg-gold px-5 py-3 text-sm font-semibold text-bg transition hover:bg-brand-700"
              >
                Start
              </button>
            </div>
          </div>
          {bonuses.map((b) => (
            <div key={b.id} className="flex items-center justify-between gap-3 rounded-2xl border border-gray-100 bg-surface p-4">
              <div>
                <p className="text-sm font-semibold text-ink">{b.label}</p>
                <p className="text-xs text-gray-500">+{fmtPts(b.amount)} pts per quiz · {b.active ? "live now" : "off"}</p>
              </div>
              <div className="flex gap-2">
                <button
                  onClick={() => act(async () => { await api(`/api/admin/bonuses/${b.id}`, { method: "PATCH", body: { active: !b.active } }); return b.active ? "Bonus turned off." : "Bonus is live."; })}
                  className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${b.active ? "bg-gold text-bg" : "border border-gray-200 text-gray-500"}`}
                >
                  {b.active ? "Turn off" : "Turn on"}
                </button>
                <button
                  onClick={() => act(async () => { await api(`/api/admin/bonuses/${b.id}`, { method: "DELETE" }); return "Deleted."; })}
                  className="rounded-lg border border-gray-200 px-3 py-1.5 text-xs text-red-300"
                >
                  Delete
                </button>
              </div>
            </div>
          ))}
          {bonuses.length === 0 && <p className="text-sm text-gray-500">No bonus events yet.</p>}
        </div>
      )}

      {tab === "users" && (
        <div className="overflow-x-auto rounded-2xl border border-gray-100 bg-surface">
          <table className="w-full min-w-[480px] text-left text-sm">
            <thead className="border-b border-white/10 text-xs uppercase tracking-wider text-gray-500">
              <tr><th className="px-4 py-3">User</th><th className="px-4 py-3">Points</th><th className="px-4 py-3">Overall rating</th></tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {users.map((u) => (
                <tr key={u.id}>
                  <td className="px-4 py-3 text-ink">{u.name ? `${u.name} · ` : ""}{u.email}</td>
                  <td className="px-4 py-3 text-gray-600">{fmtPts(u.points)}</td>
                  <td className="px-4 py-3 font-semibold text-gold">{u.overall}</td>
                </tr>
              ))}
              {users.length === 0 && <tr><td colSpan={3} className="px-4 py-6 text-center text-gray-500">No users yet.</td></tr>}
            </tbody>
          </table>
        </div>
      )}
    </AppShell>
  );
}

function Creator({ onCancel, onCreated }: { onCancel: () => void; onCreated: () => void }) {
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [reward, setReward] = useState(2.5);
  const [minutes, setMinutes] = useState(5);
  const [qs, setQs] = useState<QDraft[]>([blankQ()]);
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);

  const setQ = (i: number, patch: Partial<QDraft>) => setQs((a) => a.map((q, k) => (k === i ? { ...q, ...patch } : q)));

  const save = async () => {
    setErr("");
    setBusy(true);
    try {
      await api("/api/admin/quizzes", {
        body: { title, description, rewardPoints: reward, timeLimitSeconds: Math.round(minutes * 60), questions: qs },
      });
      onCreated();
    } catch (e) {
      setErr((e as Error).message);
      setBusy(false);
    }
  };

  return (
    <div className="mb-6 space-y-4 rounded-2xl border border-gold/30 bg-surface p-5">
      <h2 className="text-lg font-bold text-ink">New quiz</h2>
      <input className={input} placeholder="Title" value={title} onChange={(e) => setTitle(e.target.value)} />
      <input className={input} placeholder="Short description (optional)" value={description} onChange={(e) => setDescription(e.target.value)} />
      <div className="grid grid-cols-2 gap-3">
        <label className="text-xs text-gray-500">Base pay (points)
          <input type="number" min={0} step={0.01} className={`${input} mt-1`} value={reward} onChange={(e) => setReward(Number(e.target.value))} />
        </label>
        <label className="text-xs text-gray-500">Time limit (minutes)
          <input type="number" min={0.5} step={0.5} className={`${input} mt-1`} value={minutes} onChange={(e) => setMinutes(Number(e.target.value))} />
        </label>
      </div>

      {qs.map((q, i) => (
        <div key={i} className="space-y-2 rounded-xl border border-white/10 p-4">
          <div className="flex items-center justify-between">
            <p className="text-xs font-semibold uppercase tracking-wider text-gray-500">Question {i + 1}</p>
            {qs.length > 1 && <button onClick={() => setQs((a) => a.filter((_, k) => k !== i))} className="text-xs text-red-300 hover:underline">Remove</button>}
          </div>
          <input className={input} placeholder="Question text" value={q.prompt} onChange={(e) => setQ(i, { prompt: e.target.value })} />
          {q.options.map((o, n) => (
            <div key={n} className="flex items-center gap-2">
              <input type="radio" name={`c${i}`} checked={q.correctIndex === n} onChange={() => setQ(i, { correctIndex: n })} title="Correct answer" />
              <input className={input} placeholder={`Option ${n + 1}`} value={o} onChange={(e) => setQ(i, { options: q.options.map((x, k) => (k === n ? e.target.value : x)) })} />
            </div>
          ))}
          <p className="text-xs text-gray-400">Select the circle next to the correct answer. Blank options are ignored.</p>
        </div>
      ))}
      <button onClick={() => setQs((a) => [...a, blankQ()])} className="text-sm font-semibold text-gold hover:underline">+ Add question</button>

      {err && <p className="rounded-lg bg-red-500/15 px-3 py-2 text-sm text-red-300">{err}</p>}
      <div className="flex gap-3">
        <button disabled={busy} onClick={save} className="rounded-xl bg-gold px-5 py-3 text-sm font-semibold text-bg transition hover:bg-brand-700 disabled:opacity-60">Save quiz</button>
        <button onClick={onCancel} className="rounded-xl border border-gray-200 px-5 py-3 text-sm text-gray-600">Cancel</button>
      </div>
    </div>
  );
}
