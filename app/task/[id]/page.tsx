"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import AppShell from "@/components/AppShell";
import { useAuth } from "@/components/providers/AuthProvider";
import { api } from "@/lib/client";
import { fmtPts } from "@/lib/format";
import { payoutFor } from "@/lib/payout";

type Pay = { bonus: number; events: { id: number; label: string; amount: number }[] };
type State = {
  task: { id: number; title: string; description: string; reward_points: string; time_limit_seconds: number };
  state: "waiting" | "offered" | "in_progress";
  offer: { id: number; status: string; deadline_at: string | null } | null;
  pay: Pay;
  last: { status: string } | null;
};
type Work = {
  offer: { id: number; deadline_at: string; attempts: number };
  task: { title: string; instructions: string; searchPhrase: string; startUrl: string; findPrompt: string; fieldLimit: number };
  checkpoints: { searched: boolean; opened: boolean; copied: boolean };
};
type Done = { reward: number; base: number; bonus: number };

const fmt = (s: number) => `${Math.floor(s / 60)}:${String(Math.max(0, s) % 60).padStart(2, "0")}`;
const field =
  "w-full rounded-xl border border-transparent bg-white/[0.06] px-4 py-3 text-[15px] text-ink outline-none transition placeholder:text-gray-400 focus:border-gold/70 focus:ring-4 focus:ring-gold/10";

export default function TaskPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { refresh } = useAuth();
  const [data, setData] = useState<State | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState<Done | null>(null);

  const load = useCallback(async () => {
    try {
      setData(await api<State>(`/api/tasks/${id}`));
    } catch (e) {
      setError((e as Error).message);
    }
  }, [id]);

  // Poll while waiting for the admin to start the task.
  useEffect(() => {
    if (done) return;
    load();
    const t = setInterval(() => {
      if (!document.hidden) load();
    }, 4000);
    return () => clearInterval(t);
  }, [load, done]);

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
    <AppShell backHref="/home" backLabel="Back to tasks">
      {error && <p className="mb-4 rounded-lg bg-red-500/15 px-3 py-2 text-sm text-red-300">{error}</p>}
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
      ) : data.state === "offered" ? (
        <Card>
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-gold">New task offer</p>
          <h1 className="mt-2 text-2xl font-bold text-ink">{data.task.title}</h1>
          {data.task.description && <p className="mt-2 text-sm text-gray-500">{data.task.description}</p>}
          <Facts t={data.task} pay={data.pay} />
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
            <h1 className="text-xl font-bold text-ink">Waiting for the task to start</h1>
            <p className="mt-2 max-w-xs text-sm text-gray-500">
              “{data.task.title}” will appear here as an offer as soon as the admin starts it. Keep this page open.
            </p>
            <Facts t={data.task} pay={data.pay} />
          </div>
          {data.last && (
            <p className="border-t border-white/10 pt-4 text-center text-xs text-gray-500">
              {data.last.status === "completed"
                ? "You completed the last attempt."
                : data.last.status === "declined"
                ? "You declined the last offer."
                : "You didn't finish the last attempt."}
            </p>
          )}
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

function Facts({ t, pay }: { t: State["task"]; pay: Pay }) {
  const items = [
    [fmt(t.time_limit_seconds), "time limit"],
    [`+${fmtPts(payoutFor(Number(t.reward_points), pay.bonus))}`, "points"],
  ];
  return (
    <div className="mt-6 grid w-full grid-cols-2 divide-x divide-white/10 rounded-xl bg-white/[0.04] py-3 text-center">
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
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-emerald-500/20 text-2xl text-emerald-400">✓</div>
        <p className="mt-4 text-xs font-semibold uppercase tracking-[0.14em] text-gold">Task complete</p>
        <h1 className="mt-2 text-xl font-bold text-ink">{title}</h1>
        <p className="mt-4 text-sm font-semibold text-gold">+{fmtPts(done.reward)} points earned</p>
        {done.bonus > 0 && (
          <p className="mt-1 text-xs text-gray-500">{fmtPts(done.base)} base + {fmtPts(done.bonus)} bonus</p>
        )}
        <button
          onClick={onDone}
          className="mt-6 w-full rounded-xl bg-gold py-3.5 text-[15px] font-semibold text-bg transition hover:bg-brand-700"
        >
          Back to my profile
        </button>
      </div>
    </Card>
  );
}

function Check({ on, label, hint }: { on: boolean; label: string; hint?: string }) {
  return (
    <li className="flex items-start gap-3">
      <span
        className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border text-[11px] font-bold transition ${
          on ? "border-emerald-500 bg-emerald-500 text-white" : "border-gray-300 text-transparent"
        }`}
        aria-hidden
      >
        ✓
      </span>
      <span>
        <span className={`text-[15px] ${on ? "text-ink" : "text-gray-600"}`}>{label}</span>
        <span className="sr-only">{on ? " (done)" : " (not done yet)"}</span>
        {hint && !on && <span className="block text-xs text-gray-400">{hint}</span>}
      </span>
    </li>
  );
}

function Working({ offerId, onDone, onEnded }: { offerId: number; onDone: (r: Done) => void; onEnded: () => void }) {
  const [w, setW] = useState<Work | null>(null);
  const [err, setErr] = useState("");
  const [left, setLeft] = useState(0);
  const [deadline, setDeadline] = useState(0);
  const [cp, setCp] = useState({ searched: false, opened: false, copied: false });
  const [query, setQuery] = useState("");
  const [searchMsg, setSearchMsg] = useState("");
  const [view, setView] = useState<"search" | "results" | "site">("search");
  const [pageUrl, setPageUrl] = useState("");
  const [frameSrc, setFrameSrc] = useState("");
  const [copyMsg, setCopyMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [urlVal, setUrlVal] = useState("");
  const [answer, setAnswer] = useState("");
  const [submitErr, setSubmitErr] = useState("");
  const [busy, setBusy] = useState(false);
  const iframe = useRef<HTMLIFrameElement>(null);
  const ended = useRef(false);

  useEffect(() => {
    api<Work>(`/api/offers/${offerId}`)
      .then((d) => {
        setW(d);
        setCp(d.checkpoints);
        setDeadline(new Date(d.offer.deadline_at).getTime());
        if (d.checkpoints.searched) setView("results");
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

  const browse = useCallback(
    (url: string) => {
      setPageUrl(url);
      setFrameSrc(`/api/browse?offer=${offerId}&url=${encodeURIComponent(url)}`);
      setCopyMsg(null);
      setView("site");
    },
    [offerId]
  );

  // Messages from the framed page: it loaded (checkpoint 2) or a link was clicked.
  useEffect(() => {
    const onMsg = (e: MessageEvent) => {
      if (e.source !== iframe.current?.contentWindow || !e.data?.fd) return;
      const url = String(e.data.url ?? "");
      if (e.data.type === "nav") return browse(url);
      if (e.data.type === "loaded") {
        setPageUrl(url);
        setCopyMsg(null);
        api(`/api/offers/${offerId}/checkpoint`, { body: { step: "open", value: url } })
          .then(() => setCp((c) => ({ ...c, opened: true })))
          .catch(() => {});
      }
    };
    window.addEventListener("message", onMsg);
    return () => window.removeEventListener("message", onMsg);
  }, [browse, offerId]);

  if (err) return <p className="rounded-lg bg-red-500/15 px-3 py-2 text-sm text-red-300">{err}</p>;
  if (!w) return <p className="text-sm text-gray-500">Loading…</p>;
  const t = w.task;

  const doSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    setSearchMsg("");
    try {
      await api(`/api/offers/${offerId}/checkpoint`, { body: { step: "search", value: query } });
      setCp((c) => ({ ...c, searched: true }));
      setView("results");
    } catch (e2) {
      setSearchMsg((e2 as Error).message);
    }
  };

  const reportCopy = async (url: string) => {
    try {
      await api(`/api/offers/${offerId}/checkpoint`, { body: { step: "copy", value: url } });
      setCp((c) => ({ ...c, copied: true }));
      setCopyMsg({ ok: true, text: "Correct page copied. Now paste it below." });
    } catch (e) {
      setCopyMsg({ ok: false, text: (e as Error).message });
    }
  };

  const copyButton = async () => {
    try {
      await navigator.clipboard.writeText(pageUrl);
    } catch {
      /* clipboard may be blocked; the checkpoint still counts the copy action */
    }
    reportCopy(pageUrl);
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitErr("");
    setBusy(true);
    try {
      ended.current = true;
      onDone(await api<Done>(`/api/offers/${offerId}/submit`, { body: { url: urlVal, answer } }));
    } catch (e2) {
      ended.current = false;
      const msg = (e2 as Error).message;
      setSubmitErr(msg);
      if (/task has ended/i.test(msg)) setTimeout(onEnded, 2500);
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

  const allChecked = cp.searched && cp.opened && cp.copied;
  const canSubmit = allChecked && urlVal.trim() && answer.trim() && !busy;

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <div className="flex items-center justify-between text-sm">
        <span className="font-medium text-gray-500">{t.title}</span>
        <span className={`rounded-full px-3 py-1 font-semibold tabular-nums ${left <= 30 ? "bg-red-500/15 text-red-300" : "bg-white/[0.06] text-ink"}`}>
          {fmt(left)}
        </span>
      </div>

      <Card wide>
        <h2 className="text-lg font-bold text-ink">Your steps</h2>
        {t.instructions && <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-gray-600">{t.instructions}</p>}
        <ul className="mt-4 space-y-3">
          <Check on={cp.searched} label={`Search for “${t.searchPhrase}”`} hint="Type it into the search box below." />
          <Check on={cp.opened} label="Open the website" hint="Click the result. The site opens right here." />
          <Check on={cp.copied} label="Copy the address of the correct page" hint="Find the right page, then copy its address from the bar above the site." />
        </ul>
        <p className="mt-3 text-xs text-gray-400">These three tick off automatically. Then fill in the two boxes at the bottom.</p>
      </Card>

      <div className="overflow-hidden rounded-3xl border border-gray-100 bg-surface shadow-card">
        {view === "search" && (
          <form onSubmit={doSearch} className="flex flex-col items-center px-6 py-10">
            <p className="text-3xl font-bold tracking-tight text-gold">Search</p>
            <div className="mt-5 flex w-full max-w-md gap-2">
              <input
                className={field}
                placeholder="Search the web"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                autoFocus
              />
              <button className="shrink-0 rounded-xl bg-gold px-5 text-sm font-semibold text-bg transition hover:bg-brand-700">Search</button>
            </div>
            {searchMsg && <p className="mt-3 text-sm text-red-300">{searchMsg}</p>}
          </form>
        )}

        {view === "results" && (
          <div className="px-6 py-6">
            <p className="text-xs text-gray-400">Results for “{query || t.searchPhrase}”</p>
            <button onClick={() => browse(t.startUrl)} className="mt-4 block w-full rounded-2xl border border-white/10 p-4 text-left transition hover:border-gold/50">
              <span className="block truncate text-xs text-gray-400">{t.startUrl}</span>
              <span className="mt-1 block text-lg font-semibold text-gold">{new URL(t.startUrl).hostname.replace(/^www\./, "")}</span>
              <span className="mt-1 block text-sm text-gray-500">Click to open this website here in the app.</span>
            </button>
          </div>
        )}

        {view === "site" && (
          <div>
            <div className="flex items-center gap-2 border-b border-white/10 bg-white/[0.03] p-2">
              <button onClick={() => setView("results")} className="rounded-lg px-3 py-2 text-sm text-gray-500 hover:text-ink" title="Back to results">←</button>
              <input
                readOnly
                value={pageUrl}
                onCopy={() => reportCopy(pageUrl)}
                onFocus={(e) => e.currentTarget.select()}
                aria-label="Page address"
                className="min-w-0 flex-1 rounded-lg bg-white/[0.06] px-3 py-2 text-sm text-ink outline-none"
              />
              <button onClick={copyButton} className="shrink-0 rounded-lg bg-gold px-4 py-2 text-sm font-semibold text-bg transition hover:bg-brand-700">
                Copy URL
              </button>
            </div>
            {copyMsg && (
              <p className={`px-4 py-2 text-sm ${copyMsg.ok ? "bg-emerald-500/10 text-emerald-300" : "bg-red-500/10 text-red-300"}`}>{copyMsg.text}</p>
            )}
            <iframe
              ref={iframe}
              key={frameSrc}
              src={frameSrc}
              title="Task website"
              sandbox="allow-scripts allow-forms"
              referrerPolicy="no-referrer"
              className="h-[60vh] w-full bg-white"
            />
          </div>
        )}
      </div>

      <Card wide>
        <form onSubmit={submit} className="space-y-4">
          <label className="block">
            <span className="text-sm font-medium text-ink">Paste the URL you copied</span>
            <input
              className={`${field} mt-1.5`}
              maxLength={t.fieldLimit}
              value={urlVal}
              onChange={(e) => setUrlVal(e.target.value)}
              placeholder="https://…"
              inputMode="url"
              autoComplete="off"
            />
            <span className="mt-1 block text-right text-xs text-gray-400">{urlVal.length}/{t.fieldLimit}</span>
          </label>
          <label className="block">
            <span className="text-sm font-medium text-ink">{t.findPrompt}</span>
            <input
              className={`${field} mt-1.5`}
              maxLength={t.fieldLimit}
              value={answer}
              onChange={(e) => setAnswer(e.target.value)}
              placeholder="What you found on the website"
              autoComplete="off"
            />
            <span className="mt-1 block text-right text-xs text-gray-400">{answer.length}/{t.fieldLimit}</span>
          </label>
          {!allChecked && <p className="text-xs text-gray-400">Submit unlocks when all three checkpoints are ticked.</p>}
          {submitErr && <p className="rounded-lg bg-red-500/15 px-3 py-2 text-sm text-red-300">{submitErr}</p>}
          <button
            disabled={!canSubmit}
            className="w-full rounded-xl bg-gold py-3.5 text-[15px] font-semibold text-bg transition hover:bg-brand-700 disabled:opacity-40"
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
