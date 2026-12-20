"use client";

import React, { useCallback, useEffect, useState } from "react";
import AppShell from "@/components/AppShell";
import { api } from "@/lib/client";
import { closesIn, fmtPts } from "@/lib/format";
import { money } from "@/lib/score";
import { TEXT_LIMIT, type Drawing } from "@/lib/drawing";
import DrawPad from "@/components/DrawPad";

type ATask = {
  id: number; title: string; time_limit_seconds: number; archived: boolean;
  instructions: string; answer_text: string | null; answer_drawing: Drawing | null;
  expires_at: string | null; expired: boolean; in_progress: number; completed: number; abandoned: number;
};
type AOffer = {
  id: number; quiz_id: number; status: string; on_time: boolean | null; flagged: boolean; email: string; title: string;
  submitted_text: string | null; submitted_drawing: Drawing | null;
  text_pct: number | null; draw_pct: number | null; score_pct: number | null;
};
type AUser = {
  id: number; email: string; name: string | null; points: number; correct: number; errors: number; cashCents: number;
  accountScore: number; badDays: number; suspended: boolean;
};
type AAppeal = { id: number; message: string; status: string; created_at: string; user_id: number; email: string; name: string | null; suspended: boolean };
type ASavings = {
  savings: { feesCents: number; promoCents: number; giveawaysCents: number; giftCardsCents: number; balanceCents: number };
  totals: { conversions: number; points: number; user_cents: number };
  promocode: { code: string; amount_cents: number; max_uses: number; used: number; created_at: string } | null;
};
type AGiveaway = { id: number; title: string; target_score: number; reward_cents: number; max_winners: number; winners: number; ends_at: string; live: boolean };
type AGift = { id: number; email: string; amount_cents: number; points: number; status: string; code: string | null; created_at: string };
type Tab = "tasks" | "activity" | "users" | "appeals" | "savings" | "gift cards" | "cleanup";

const input =
  "w-full rounded-xl border border-transparent bg-black/[0.05] px-4 py-3 text-[15px] text-ink outline-none transition placeholder:text-gray-400 focus:border-gold/70 focus:ring-4 focus:ring-gold/10";

export default function AdminPage() {
  const [tab, setTab] = useState<Tab>("tasks");
  const [tasks, setTasks] = useState<ATask[]>([]);
  const [offers, setOffers] = useState<AOffer[]>([]);
  const [users, setUsers] = useState<AUser[]>([]);
  const [sv, setSv] = useState<ASavings | null>(null);
  const [giveaways, setGiveaways] = useState<AGiveaway[]>([]);
  const [gifts, setGifts] = useState<AGift[]>([]);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [viewing, setViewing] = useState<AOffer | null>(null);
  const [appeals, setAppeals] = useState<AAppeal[]>([]);
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    const c = setInterval(() => setNow(Date.now()), 15000);
    return () => clearInterval(c);
  }, []);
  const [creating, setCreating] = useState(false);

  const flash = (ok: boolean, text: string) => {
    setMsg({ ok, text });
    setTimeout(() => setMsg(null), 4000);
  };

  const load = useCallback(async () => {
    try {
      const [q, o, u, s, gv, gc] = await Promise.all([
        api<{ tasks: ATask[] }>("/api/admin/tasks"),
        api<{ offers: AOffer[] }>("/api/admin/offers"),
        api<{ users: AUser[] }>("/api/admin/users"),
        api<ASavings>("/api/admin/savings"),
        api<{ giveaways: AGiveaway[] }>("/api/admin/giveaways"),
        api<{ giftCards: AGift[] }>("/api/admin/giftcards"),
      ]);
      api<{ appeals: AAppeal[] }>("/api/admin/appeals").then((r) => setAppeals(r.appeals)).catch(() => {});
      setSv(s);
      setGiveaways(gv.giveaways);
      setGifts(gc.giftCards);
      setTasks(q.tasks);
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

  return (
    <AppShell admin title="Admin" subtitle="New tasks open to every user right away and close after 1 hour" right={<span className="rounded-full bg-gold/15 px-3 py-1.5 text-xs font-semibold text-gold">Admin</span>}>
      {msg && (
        <div className={`fixed left-1/2 top-20 z-50 -translate-x-1/2 rounded-xl px-4 py-3 text-sm font-medium shadow-lg ${msg.ok ? "bg-emerald-600 text-white" : "bg-red-600 text-white"}`}>
          {msg.text}
        </div>
      )}

      <div className="mb-5 flex flex-wrap gap-2">
        {(["tasks", "activity", "users", "appeals", "savings", "gift cards", "cleanup"] as Tab[]).map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={`rounded-full px-4 py-1.5 text-sm font-medium capitalize transition ${
              tab === t ? "bg-gold text-white" : "border border-gray-200 text-gray-600 hover:border-gold/40"
            }`}
          >
            {t}
          </button>
        ))}
      </div>

      {tab === "tasks" && (
        <>
          {creating ? (
            <Creator
              onCancel={() => setCreating(false)}
              onCreated={() => { setCreating(false); flash(true, "Task is open to all users for 1 hour."); load(); }}
            />
          ) : (
            <button onClick={() => setCreating(true)} className="mb-4 rounded-xl bg-gold px-5 py-3 text-sm font-semibold text-white transition hover:bg-brand-700">
              + New task
            </button>
          )}
          <div className="grid gap-3 md:grid-cols-2">
            {tasks.map((q) => (
              <div key={q.id} className={`rounded-2xl border border-gray-100 bg-surface p-4 shadow-card ${q.archived ? "opacity-50" : ""}`}>
                <div className="flex items-start justify-between gap-2">
                  <h3 className="text-base font-semibold text-ink">{q.title}</h3>
                </div>
                <p className="mt-1 text-xs text-gray-500">
                  {Math.round(q.time_limit_seconds / 60 * 10) / 10} min ·{" "}
                  {[q.answer_text && "text", q.answer_drawing && "drawing"].filter(Boolean).join(" + ")}
                </p>
                <p className="mt-1 line-clamp-2 text-xs text-gray-400">{q.instructions}</p>
                {q.answer_text && <p className="mt-1 line-clamp-2 text-xs text-gray-500">Answer: {q.answer_text}</p>}
                {q.answer_drawing && <DrawPad value={q.answer_drawing} className="mt-2 w-40" />}
                <p className="mt-3 text-xs text-gray-500">
                  {q.in_progress} working · {q.completed} completed · {q.abandoned} left
                </p>
                <div className="mt-4 flex items-center gap-2">
                  <span className={`flex-1 rounded-xl py-2.5 text-center text-sm font-semibold ${!q.archived && !q.expired ? "bg-gold/15 text-gold" : "bg-black/[0.03] text-gray-500"}`}>
                    {q.archived ? "Archived" : q.expired ? "Closed" : closesIn(q.expires_at, now) ?? "Open (no time limit)"}
                  </span>
                  <button
                    title="Archiving an open task closes it early; it then doesn't count toward that day's rule"
                    onClick={() => act(async () => { await api(`/api/admin/tasks/${q.id}/archive`, { body: { archived: !q.archived } }); return q.archived ? "Restored." : "Archived."; })}
                    className="rounded-xl border border-gray-200 px-4 py-2.5 text-sm text-gray-600 transition hover:border-gold/40"
                  >
                    {q.archived ? "Restore" : "Archive"}
                  </button>
                </div>
              </div>
            ))}
            {tasks.length === 0 && !creating && <p className="text-sm text-gray-500">No tasks yet. Create your first one.</p>}
          </div>
        </>
      )}

      {tab === "activity" && (
        <>
          {viewing && <Submission o={viewing} task={tasks.find((t) => t.id === viewing.quiz_id)} />}
        <div className="overflow-x-auto rounded-2xl border border-gray-100 bg-surface">
          <table className="w-full min-w-[640px] text-left text-sm">
            <thead className="border-b border-white/10 text-xs uppercase tracking-wider text-gray-500">
              <tr><th className="px-4 py-3">User</th><th className="px-4 py-3">Task</th><th className="px-4 py-3">Status</th><th className="px-4 py-3">Text / drawing match</th><th className="px-4 py-3">Score</th><th className="px-4 py-3" /></tr>
            </thead>
            <tbody className="divide-y divide-black/5">
              {offers.map((o) => (
                <tr key={o.id}>
                  <td className="px-4 py-3 text-ink">{o.email}</td>
                  <td className="px-4 py-3 text-gray-600">{o.title}</td>
                  <td className="px-4 py-3 text-gray-600">{o.status.replace("_", " ")}{o.status === "completed" && !o.on_time ? " (late)" : ""}</td>
                  <td className="px-4 py-3 text-gray-600">
                    {o.text_pct === null && o.draw_pct === null ? "—" : [o.text_pct, o.draw_pct].map((v) => (v === null ? "—" : `${Math.round(v * 100)}%`)).join(" / ")}
                  </td>
                  <td className="px-4 py-3 text-gray-600">{o.score_pct === null ? "—" : `${Math.round(o.score_pct * 100)}%`}</td>
                  <td className="space-x-2 whitespace-nowrap px-4 py-3 text-right">
                    {o.status === "completed" && (
                      <button
                        onClick={() => setViewing(viewing?.id === o.id ? null : o)}
                        className="rounded-lg border border-gray-200 px-3 py-1.5 text-xs font-semibold text-gray-500 hover:border-gold/40"
                      >
                        {viewing?.id === o.id ? "Hide" : "View"}
                      </button>
                    )}
                    {o.status === "completed" && (
                      <button
                        onClick={() => act(async () => { await api(`/api/admin/offers/${o.id}/flag`, { body: { flagged: !o.flagged } }); return o.flagged ? "Flag removed." : "Flagged as issue."; })}
                        className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${o.flagged ? "bg-red-500/20 text-red-700" : "border border-gray-200 text-gray-500 hover:border-gold/40"}`}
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
        </>
      )}

      {tab === "savings" && sv && <SavingsTab sv={sv} giveaways={giveaways} act={act} />}

      {tab === "gift cards" && <GiftCardsTab gifts={gifts} act={act} />}

      {tab === "cleanup" && <CleanupTab act={act} />}

      {tab === "appeals" && (
        <div className="space-y-3">
          <p className="text-xs text-gray-500">
            Accounts are suspended after 10 bad days (didn&apos;t open the app, or fewer than 2 correct tasks on a day with
            tasks). Approving an appeal lifts the suspension and restarts the user&apos;s Account Score at 100.
          </p>
          {appeals.map((ap) => (
            <div key={ap.id} className="rounded-2xl border border-gray-100 bg-surface p-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-ink">{ap.name ? `${ap.name} · ` : ""}{ap.email}</p>
                  <p className="text-xs text-gray-500">
                    {new Date(ap.created_at).toLocaleString()} · {ap.status}{ap.suspended ? " · suspended" : ""}
                  </p>
                  <p className="mt-2 whitespace-pre-wrap text-sm text-gray-600">{ap.message}</p>
                </div>
                {ap.status === "pending" && (
                  <div className="flex gap-2">
                    <button
                      onClick={() => act(async () => { await api(`/api/admin/appeals/${ap.id}/review`, { body: { action: "approve" } }); return "Appeal approved — account restored."; })}
                      className="rounded-lg bg-gold px-3 py-1.5 text-xs font-semibold text-white"
                    >
                      Approve
                    </button>
                    <button
                      onClick={() => act(async () => { await api(`/api/admin/appeals/${ap.id}/review`, { body: { action: "reject" } }); return "Appeal rejected."; })}
                      className="rounded-lg border border-gray-200 px-3 py-1.5 text-xs text-red-700"
                    >
                      Reject
                    </button>
                  </div>
                )}
              </div>
            </div>
          ))}
          {appeals.length === 0 && <p className="text-sm text-gray-500">No appeals yet.</p>}
        </div>
      )}

      {tab === "users" && (
        <div className="overflow-x-auto rounded-2xl border border-gray-100 bg-surface">
          <table className="w-full min-w-[480px] text-left text-sm">
            <thead className="border-b border-white/10 text-xs uppercase tracking-wider text-gray-500">
              <tr><th className="px-4 py-3">User</th><th className="px-4 py-3">Overall Score</th><th className="px-4 py-3">Correct / Errors</th><th className="px-4 py-3">Lifetime earnings</th><th className="px-4 py-3">Account Score</th></tr>
            </thead>
            <tbody className="divide-y divide-black/5">
              {users.map((u) => (
                <tr key={u.id}>
                  <td className="px-4 py-3 text-ink">{u.name ? `${u.name} · ` : ""}{u.email}</td>
                  <td className="px-4 py-3 text-gray-600">{fmtPts(u.points)}</td>
                  <td className="px-4 py-3 text-gray-600">{u.correct} / {u.errors}</td>
                  <td className="px-4 py-3 text-gray-600">{money(u.cashCents)}</td>
                  <td className="px-4 py-3">
                    <span className={u.accountScore <= 30 ? "text-red-700" : "text-gray-600"}>{u.accountScore}/100</span>
                    <span className="text-xs text-gray-500"> · {u.badDays} bad {u.badDays === 1 ? "day" : "days"}</span>
                    {u.suspended && <span className="ml-2 rounded-full bg-red-500/20 px-2 py-0.5 text-xs font-semibold text-red-700">Suspended</span>}
                  </td>
                </tr>
              ))}
              {users.length === 0 && <tr><td colSpan={5} className="px-4 py-6 text-center text-gray-500">No users yet.</td></tr>}
            </tbody>
          </table>
        </div>
      )}
    </AppShell>
  );
}

function Creator({ onCancel, onCreated }: { onCancel: () => void; onCreated: () => void }) {
  const [f, setF] = useState({ title: "", description: "", instructions: "", answerText: "" });
  const [drawing, setDrawing] = useState<Drawing>([]);
  const [minutes, setMinutes] = useState(10);
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
    setF((v) => ({ ...v, [k]: e.target.value }));

  const save = async () => {
    setErr("");
    setBusy(true);
    try {
      await api("/api/admin/tasks", { body: { ...f, answerDrawing: drawing, timeLimitSeconds: Math.round(minutes * 60) } });
      onCreated();
    } catch (e) {
      setErr((e as Error).message);
      setBusy(false);
    }
  };

  const lbl = "block text-xs text-gray-500";
  return (
    <div className="mb-6 space-y-4 rounded-2xl border border-gold/30 bg-surface p-5">
      <h2 className="text-lg font-bold text-ink">New write &amp; draw task</h2>
      <input className={input} placeholder="Title" value={f.title} onChange={set("title")} />
      <input className={input} placeholder="Short description (shown on the task card)" value={f.description} onChange={set("description")} />
      <label className={lbl}>Instructions the user will see — say what to write and what to draw
        <textarea className={`${input} mt-1 min-h-[88px]`} placeholder="e.g. Write the welcome message from our homepage, then draw our logo." value={f.instructions} onChange={set("instructions")} />
      </label>

      <div className="space-y-3 rounded-xl border border-white/10 p-4">
        <p className="text-xs font-semibold uppercase tracking-wider text-gray-500">Hidden answer (never shown to users)</p>
        <label className={lbl}>Answer text — leave empty if the task is drawing only
          <textarea className={`${input} mt-1 min-h-[140px]`} maxLength={TEXT_LIMIT} value={f.answerText} onChange={set("answerText")} placeholder="The paragraphs the user's text is compared with" />
          <span className="mt-1 block text-right text-gray-400">{f.answerText.length}/{TEXT_LIMIT}</span>
        </label>
        <div className={lbl}>Answer drawing — leave empty if the task is text only
          <DrawPad value={drawing} onChange={setDrawing} className="mt-1" />
        </div>
        <p className="text-xs text-gray-500">
          Users see a text box and/or a drawing box for the parts you fill in. Their score is how closely they match
          (both parts count equally), −10% if late. 80%+ counts as correct. Drawings are compared by shape, not position or size.
        </p>
      </div>

      <p className="text-xs text-gray-500">
        Saving opens the task to every user right away for 1 hour. Each day you post tasks, users must open the app and
        get at least 2 correct (80%+) or lose 10 Account Score — so post at least 2 tasks on any day you post.
      </p>
      <label className={lbl}>Time to finish once started (minutes)
        <input type="number" min={1} step={0.5} className={`${input} mt-1 max-w-[160px]`} value={minutes} onChange={(e) => setMinutes(Number(e.target.value))} />
      </label>

      {err && <p className="rounded-lg bg-red-500/15 px-3 py-2 text-sm text-red-700">{err}</p>}
      <div className="flex gap-3">
        <button disabled={busy} onClick={save} className="rounded-xl bg-gold px-5 py-3 text-sm font-semibold text-white transition hover:bg-brand-700 disabled:opacity-60">Save and open task</button>
        <button onClick={onCancel} className="rounded-xl border border-gray-200 px-5 py-3 text-sm text-gray-600">Cancel</button>
      </div>
    </div>
  );
}

function Submission({ o, task }: { o: AOffer; task?: ATask }) {
  const pct = (v: number | null) => (v === null ? "" : ` · ${Math.round(v * 100)}% match`);
  return (
    <div className="mb-4 rounded-2xl border border-gold/30 bg-surface p-5">
      <h3 className="text-base font-bold text-ink">{o.email} · {o.title}</h3>
      <div className="mt-4 grid gap-5 md:grid-cols-2">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-gray-500">User&apos;s answer</p>
          {o.submitted_text !== null && (
            <>
              <p className="mt-2 text-xs text-gray-500">Text{pct(o.text_pct)}</p>
              <p className="mt-1 whitespace-pre-wrap rounded-xl bg-black/[0.03] p-3 text-sm text-ink">{o.submitted_text}</p>
            </>
          )}
          {o.submitted_drawing && (
            <>
              <p className="mt-3 text-xs text-gray-500">Drawing{pct(o.draw_pct)}</p>
              <DrawPad value={o.submitted_drawing} className="mt-1" />
            </>
          )}
        </div>
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-gray-500">Correct answer</p>
          {task?.answer_text && (
            <>
              <p className="mt-2 text-xs text-gray-500">Text</p>
              <p className="mt-1 whitespace-pre-wrap rounded-xl bg-black/[0.03] p-3 text-sm text-ink">{task.answer_text}</p>
            </>
          )}
          {task?.answer_drawing && (
            <>
              <p className="mt-3 text-xs text-gray-500">Drawing</p>
              <DrawPad value={task.answer_drawing} className="mt-1" />
            </>
          )}
          {!task && <p className="mt-2 text-sm text-gray-500">This task is no longer listed.</p>}
        </div>
      </div>
    </div>
  );
}

type Act = (fn: () => Promise<string>) => Promise<void>;
const cents = (dollars: number) => Math.round(dollars * 100);

function SavingsTab({ sv, giveaways, act }: { sv: ASavings; giveaways: AGiveaway[]; act: Act }) {
  const [code, setCode] = useState("");
  const [promoAmt, setPromoAmt] = useState(0.01);
  const [promoUses, setPromoUses] = useState(10);
  const [g, setG] = useState({ title: "Reach Overall Score 30 within 7 days", target: 30, reward: 0.02, winners: 10, days: 7 });
  const s = sv.savings;
  return (
    <div className="space-y-4">
      <div className="rounded-2xl border border-gold/30 bg-surface p-5">
        <p className="text-xs font-medium uppercase tracking-[0.14em] text-gray-500">Admin Savings balance</p>
        <p className="mt-1 text-4xl font-bold text-gold">{money(s.balanceCents)}</p>
        <p className="mt-2 text-xs text-gray-500">
          Funded only by the 30% fee on user conversions — it can&apos;t be topped up manually.
        </p>
        <dl className="mt-4 grid grid-cols-2 gap-2 text-sm sm:grid-cols-4">
          <div><dt className="text-xs text-gray-500">Fees collected</dt><dd className="font-semibold text-ink">+{money(s.feesCents)}</dd></div>
          <div><dt className="text-xs text-gray-500">Promocode</dt><dd className="font-semibold text-ink">−{money(s.promoCents)}</dd></div>
          <div><dt className="text-xs text-gray-500">Giveaways</dt><dd className="font-semibold text-ink">−{money(s.giveawaysCents)}</dd></div>
          <div><dt className="text-xs text-gray-500">Gift cards</dt><dd className="font-semibold text-ink">−{money(s.giftCardsCents)}</dd></div>
        </dl>
        <p className="mt-3 text-xs text-gray-500">
          {sv.totals.conversions} conversions · {sv.totals.points} points converted · {money(sv.totals.user_cents)} paid to users
        </p>
      </div>

      <div className="rounded-2xl border border-gray-100 bg-surface p-5">
        <h2 className="text-lg font-bold text-ink">One-time promocode</h2>
        {sv.promocode ? (
          <p className="mt-2 text-sm text-gray-600">
            Code <span className="font-mono text-ink">{sv.promocode.code}</span> · {money(sv.promocode.amount_cents)} per use ·{" "}
            {sv.promocode.used}/{sv.promocode.max_uses} used. The promocode can only be created once.
          </p>
        ) : (
          <>
            <p className="mt-1 text-xs text-gray-500">Can be created only once. Amount × uses is taken from savings.</p>
            <div className="mt-3 grid gap-3 sm:grid-cols-[1fr_140px_120px_auto]">
              <input className={input} placeholder="CODE" value={code} onChange={(e) => setCode(e.target.value)} maxLength={32} />
              <label className="text-xs text-gray-500">$ per use
                <input type="number" min={0.01} step={0.01} className={`${input} mt-1`} value={promoAmt} onChange={(e) => setPromoAmt(Number(e.target.value))} />
              </label>
              <label className="text-xs text-gray-500">Uses
                <input type="number" min={1} step={1} className={`${input} mt-1`} value={promoUses} onChange={(e) => setPromoUses(Number(e.target.value))} />
              </label>
              <button
                onClick={() => act(async () => {
                  const r = await api<{ cost: string }>("/api/admin/promocode", { body: { code, amountCents: cents(promoAmt), maxUses: promoUses } });
                  return `Promocode created (${r.cost} from savings).`;
                })}
                className="self-end rounded-xl bg-gold px-5 py-3 text-sm font-semibold text-white transition hover:bg-brand-700"
              >
                Create
              </button>
            </div>
            <p className="mt-2 text-xs text-gray-500">Cost: {money(cents(promoAmt) * (promoUses || 0))}</p>
          </>
        )}
      </div>

      <div className="rounded-2xl border border-gray-100 bg-surface p-5">
        <h2 className="text-lg font-bold text-ink">New giveaway</h2>
        <p className="mt-1 text-xs text-gray-500">Time-limited challenge. Reward × winners is reserved from savings; unclaimed money returns when it ends.</p>
        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          <input className={`${input} sm:col-span-2`} placeholder="Title" value={g.title} onChange={(e) => setG({ ...g, title: e.target.value })} />
          <label className="text-xs text-gray-500">Target Overall Score
            <input type="number" min={1} className={`${input} mt-1`} value={g.target} onChange={(e) => setG({ ...g, target: Number(e.target.value) })} />
          </label>
          <label className="text-xs text-gray-500">Reward per winner ($)
            <input type="number" min={0.01} step={0.01} className={`${input} mt-1`} value={g.reward} onChange={(e) => setG({ ...g, reward: Number(e.target.value) })} />
          </label>
          <label className="text-xs text-gray-500">Max winners
            <input type="number" min={1} className={`${input} mt-1`} value={g.winners} onChange={(e) => setG({ ...g, winners: Number(e.target.value) })} />
          </label>
          <label className="text-xs text-gray-500">Duration (days)
            <input type="number" min={1} className={`${input} mt-1`} value={g.days} onChange={(e) => setG({ ...g, days: Number(e.target.value) })} />
          </label>
        </div>
        <div className="mt-3 flex items-center gap-3">
          <button
            onClick={() => act(async () => {
              const r = await api<{ reserved: string }>("/api/admin/giveaways", {
                body: { title: g.title, targetScore: g.target, rewardCents: cents(g.reward), maxWinners: g.winners, days: g.days },
              });
              return `Giveaway started (${r.reserved} reserved).`;
            })}
            className="rounded-xl bg-gold px-5 py-3 text-sm font-semibold text-white transition hover:bg-brand-700"
          >
            Start giveaway
          </button>
          <span className="text-xs text-gray-500">Reserves {money(cents(g.reward) * (g.winners || 0))}</span>
        </div>
      </div>

      {giveaways.map((gv) => (
        <div key={gv.id} className="flex items-center justify-between gap-3 rounded-2xl border border-gray-100 bg-surface p-4">
          <div>
            <p className="text-sm font-semibold text-ink">{gv.title}</p>
            <p className="text-xs text-gray-500">
              Score {fmtPts(gv.target_score)} → {money(gv.reward_cents)} · {gv.winners}/{gv.max_winners} claimed ·{" "}
              {gv.live ? `ends ${new Date(gv.ends_at).toLocaleString()}` : "ended"}
            </p>
          </div>
          <span className={`rounded-full px-3 py-1 text-xs font-semibold ${gv.live ? "bg-gold text-white" : "border border-gray-200 text-gray-500"}`}>
            {gv.live ? "Live" : "Ended"}
          </span>
        </div>
      ))}
    </div>
  );
}

function GiftCardsTab({ gifts, act }: { gifts: AGift[]; act: Act }) {
  const [codes, setCodes] = useState<Record<number, string>>({});
  return (
    <div className="space-y-3">
      <p className="text-xs text-gray-500">
        Every $1.00 of cash a user earns unlocks one $1 gift card, paid from Admin Savings (it needs at least $1).
        Send the card, then enter its code here. Rejecting returns the $1 to savings and gives the user the claim back.
      </p>
      {gifts.map((g) => (
        <div key={g.id} className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-gray-100 bg-surface p-4">
          <div>
            <p className="text-sm font-semibold text-ink">{g.email} · {money(g.amount_cents)}</p>
            <p className="text-xs text-gray-500">
              {new Date(g.created_at).toLocaleString()} · {fmtPts(g.points)} points · {g.status}
              {g.code && <> · code {g.code}</>}
            </p>
          </div>
          {g.status === "pending" && (
            <div className="flex gap-2">
              <input
                className="rounded-lg bg-black/[0.05] px-3 py-1.5 text-xs text-ink outline-none"
                placeholder="Gift card code"
                value={codes[g.id] ?? ""}
                onChange={(e) => setCodes({ ...codes, [g.id]: e.target.value })}
              />
              <button
                onClick={() => act(async () => { await api(`/api/admin/giftcards/${g.id}`, { method: "PATCH", body: { status: "sent", code: codes[g.id] } }); return "Marked as sent."; })}
                className="rounded-lg bg-gold px-3 py-1.5 text-xs font-semibold text-white"
              >
                Mark sent
              </button>
              <button
                onClick={() => act(async () => { await api(`/api/admin/giftcards/${g.id}`, { method: "PATCH", body: { status: "rejected" } }); return "Rejected and refunded."; })}
                className="rounded-lg border border-gray-200 px-3 py-1.5 text-xs text-red-700"
              >
                Reject
              </button>
            </div>
          )}
        </div>
      ))}
      {gifts.length === 0 && <p className="text-sm text-gray-500">No gift card requests yet.</p>}
    </div>
  );
}

type Legacy = {
  quizzes: number; completed: number; offers: number; users: number;
  list: { id: number; title: string; created_at: string; completed: number }[];
};

function CleanupTab({ act }: { act: Act }) {
  const [l, setL] = useState<Legacy | null>(null);
  const [typed, setTyped] = useState("");
  const load = useCallback(() => { api<Legacy>("/api/admin/legacy").then(setL).catch(() => {}); }, []);
  useEffect(() => { load(); }, [load]);
  if (!l) return <p className="text-sm text-gray-500">Loading…</p>;
  return (
    <div className="space-y-4">
      <div className="rounded-2xl border border-red-500/30 bg-surface p-5">
        <h2 className="text-lg font-bold text-ink">Erase legacy quizzes</h2>
        <p className="mt-1 text-sm text-gray-600">
          Old multiple-choice quizzes from before browse-and-find tasks. Their completed results still count
          toward users&apos; Overall Score as 100% correct. Erasing removes the quizzes, their questions and every
          result on them. <b className="text-ink">This cannot be undone.</b>
        </p>
        <dl className="mt-4 grid grid-cols-2 gap-2 text-sm sm:grid-cols-4">
          <div><dt className="text-xs text-gray-500">Legacy quizzes</dt><dd className="font-semibold text-ink">{l.quizzes}</dd></div>
          <div><dt className="text-xs text-gray-500">Completed results</dt><dd className="font-semibold text-ink">{l.completed}</dd></div>
          <div><dt className="text-xs text-gray-500">All results</dt><dd className="font-semibold text-ink">{l.offers}</dd></div>
          <div><dt className="text-xs text-gray-500">Users affected</dt><dd className="font-semibold text-ink">{l.users}</dd></div>
        </dl>
        {l.quizzes > 0 && (
          <>
            <p className="mt-4 text-xs text-gold">
              Affected users&apos; Overall Score will go down, because these results stop counting. Points they already
              converted or used for gift cards stay spent, so some scores may drop below zero.
            </p>
            <div className="mt-4 flex flex-wrap items-center gap-3">
              <input
                className="rounded-xl bg-black/[0.05] px-4 py-2.5 text-sm text-ink outline-none"
                placeholder="Type ERASE to confirm"
                value={typed}
                onChange={(e) => setTyped(e.target.value)}
              />
              <button
                disabled={typed !== "ERASE"}
                onClick={() => act(async () => {
                  const r = await api<{ erased: { quizzes: number; completed: number } }>("/api/admin/legacy", { body: { confirm: typed } });
                  setTyped("");
                  load();
                  return `Erased ${r.erased.quizzes} legacy quizzes and ${r.erased.completed} completed results.`;
                })}
                className="rounded-xl bg-red-600 px-5 py-2.5 text-sm font-semibold text-white disabled:opacity-40"
              >
                Erase all legacy quizzes
              </button>
            </div>
          </>
        )}
        {l.quizzes === 0 && <p className="mt-4 text-sm text-emerald-700">No legacy quizzes left.</p>}
      </div>
      {l.list.length > 0 && (
        <div className="divide-y divide-black/5 overflow-hidden rounded-2xl border border-gray-100 bg-surface">
          {l.list.map((q) => (
            <div key={q.id} className="flex items-center justify-between px-4 py-3 text-sm">
              <span className="text-ink">{q.title}</span>
              <span className="text-xs text-gray-500">{new Date(q.created_at).toLocaleDateString()} · {q.completed} completed</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
