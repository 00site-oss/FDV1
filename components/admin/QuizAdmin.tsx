"use client";

import React, { useEffect, useState } from "react";
import { api } from "@/lib/client";
import { Empty, Figure, HAIR, Head, Loading, Status, Switch, box, btn, btn2, danger, input, label, list, num, when, type SectionProps } from "./ui";

type Question = { id: string; text: string; options: { id: string; text: string }[]; correct: string; explain: string };
type Settings = { enabled: boolean; pass_pct: number; points: number; wait_hours: number; questions: Question[] };
type Data = { settings: Settings; stats: { passed: number; failed: number }; locked: { id: number; email: string; score: number; total: number; until: string }[] };

const newId = () => Math.random().toString(36).slice(2, 12).padEnd(8, "0");
const blank = (): Question => { const options = [1, 2, 3, 4].map(() => ({ id: newId(), text: "" })); return { id: newId(), text: "", options, correct: options[0].id, explain: "" }; };

/** The quiz new visitors have to pass before their account is created. */
export default function QuizAdmin({ act, tick }: SectionProps) {
  const [d, setD] = useState<Data | null>(null);
  const [f, setF] = useState<Settings | null>(null); // what's being edited
  const [saved, setSaved] = useState("");
  const [open, setOpen] = useState<string | null>(null);

  const load = async (fresh: boolean) => {
    const x = await api<Data>("/api/admin/quiz");
    setD(x);
    if (fresh) { setF(x.settings); setSaved(JSON.stringify(x.settings)); }
  };
  useEffect(() => { load(true).catch(() => {}); }, []);
  useEffect(() => { if (tick) load(false).catch(() => {}); }, [tick]); // keeps unsaved edits

  if (!d || !f) return <><Head title="Sign-up quiz" /><Loading /></>;
  const put = (x: Partial<Settings>) => setF({ ...f, ...x });
  const setQ = (id: string, x: Partial<Question>) => put({ questions: f.questions.map((q) => (q.id === id ? { ...q, ...x } : q)) });
  const move = (i: number, by: number) => { const q = [...f.questions]; [q[i], q[i + by]] = [q[i + by], q[i]]; put({ questions: q }); };
  const dirty = JSON.stringify(f) !== saved;
  const n = f.questions.length;
  const need = Math.max(1, Math.ceil((n * f.pass_pct) / 100 - 1e-9));
  const save = () => act(async () => { await api("/api/admin/quiz", { method: "PUT", body: f }); await load(true); return "Quiz saved."; });
  const saveBtn = <div className="flex items-center gap-3">{dirty && <Status tone="wait">Not saved yet</Status>}<button type="button" className={btn} disabled={!dirty} onClick={save}>Save</button></div>;
  const numField = (k: "pass_pct" | "points" | "wait_hours", text: string, help: string, max: number, min = 0) => (
    <label className={label}>
      {text}
      <input className={`${input} mt-1`} type="number" min={min} max={max} value={f[k]} onChange={(e) => put({ [k]: Number(e.target.value) })} />
      <span className="mt-1 block text-gray-500">{help}</span>
    </label>
  );

  return (
    <>
      <Head title="Sign-up quiz" action={saveBtn}>New visitors answer these questions before their account is created. Passing gives them the welcome points.</Head>

      <div className={`${box} mb-3 px-4 py-3`}>
        <div className="flex items-center justify-between gap-4">
          <span><b className="font-semibold">Quiz before sign-up</b><span className="block text-[13px] text-gray-500">{f.enabled ? "On: nobody can join without passing" : "Off: anyone can join, without welcome points"}</span></span>
          <Switch name="Quiz before sign-up" on={f.enabled} onChange={(enabled) => put({ enabled })} />
        </div>
        <div className={`mt-3 grid gap-3 border-t ${HAIR} pt-3 sm:grid-cols-3`}>
          {numField("pass_pct", "Passing score (%)", n ? `${need} of ${n} right` : "No questions yet", 100, 1)}
          {numField("points", "Welcome points", `$${(f.points / 1000).toFixed(2)} for each new member`, 10000)}
          {numField("wait_hours", "Wait after failing (hours)", f.wait_hours ? "Sign-up stays locked this long" : "0 = they can retry right away", 168)}
        </div>
      </div>

      <dl className={`${box} mb-5 grid grid-cols-3 gap-x-4 px-4 py-3`}>
        <Figure k="Passed (30 days)">{num(d.stats.passed)}</Figure>
        <Figure k="Failed (30 days)">{num(d.stats.failed)}</Figure>
        <Figure k="Locked now">{num(d.locked.length)}</Figure>
      </dl>

      <div className="mb-2 flex items-center justify-between gap-3">
        <h2 className="text-[16px]">Questions</h2>
        <button type="button" className={btn2} disabled={n >= 30} onClick={() => { const q = blank(); put({ questions: [...f.questions, q] }); setOpen(q.id); }}>Add question</button>
      </div>
      {!n ? <Empty>No questions yet.</Empty> : (
        <ol className={list}>
          {f.questions.map((q, i) => (
            <li key={q.id}>
              <div className="flex items-center gap-3 px-4 py-3">
                <span className="w-5 shrink-0 text-gray-500">{i + 1}</span>
                <div className="min-w-0 flex-1">
                  <p className="font-semibold">{q.text || "New question"}</p>
                  <p className="truncate text-[13px] text-gold">{q.options.find((o) => o.id === q.correct)?.text || "No answer yet"}</p>
                </div>
                <button type="button" className={btn2} aria-expanded={open === q.id} onClick={() => setOpen(open === q.id ? null : q.id)}>{open === q.id ? "Close" : "Edit"}</button>
              </div>
              {open === q.id && (
                <div className={`space-y-3 border-t ${HAIR} bg-deep px-4 py-4`}>
                  <label className={label}>Question<input className={`${input} mt-1`} maxLength={300} value={q.text} onChange={(e) => setQ(q.id, { text: e.target.value })} /></label>
                  <fieldset>
                    <legend className={label}>Answers (mark the right one, they&apos;re shown in random order)</legend>
                    <div className="mt-1 space-y-2">
                      {q.options.map((o, j) => (
                        <div key={o.id} className="flex items-center gap-2.5">
                          <input type="radio" name={`right-${q.id}`} aria-label={`Answer ${j + 1} is right`} checked={q.correct === o.id} onChange={() => setQ(q.id, { correct: o.id })} className="h-4 w-4 shrink-0 accent-[#EBCB82]" />
                          <input aria-label={`Answer ${j + 1}`} className={input} maxLength={200} value={o.text} onChange={(e) => setQ(q.id, { options: q.options.map((x) => (x.id === o.id ? { ...x, text: e.target.value } : x)) })} />
                          <button type="button" aria-label={`Remove answer ${j + 1}`} disabled={q.options.length <= 2 || q.correct === o.id} title={q.correct === o.id ? "Mark another answer as right first" : undefined} className={`${danger} !px-2 disabled:opacity-30`} onClick={() => setQ(q.id, { options: q.options.filter((x) => x.id !== o.id) })}>Remove</button>
                        </div>
                      ))}
                    </div>
                    {q.options.length < 6 && <button type="button" className="mt-2 text-[13px] font-semibold text-brand-400 hover:underline" onClick={() => setQ(q.id, { options: [...q.options, { id: newId(), text: "" }] })}>Add answer</button>}
                  </fieldset>
                  <label className={label}>Explanation (shown after the quiz)<textarea rows={2} className={`${input} mt-1`} maxLength={600} value={q.explain} onChange={(e) => setQ(q.id, { explain: e.target.value })} /></label>
                  <div className="flex flex-wrap items-center gap-2">
                    <button type="button" className={btn2} disabled={!i} onClick={() => move(i, -1)}>Move up</button>
                    <button type="button" className={btn2} disabled={i === n - 1} onClick={() => move(i, 1)}>Move down</button>
                    <button type="button" className={`${danger} ml-auto`} onClick={() => { put({ questions: f.questions.filter((x) => x.id !== q.id) }); setOpen(null); }}>Delete question</button>
                  </div>
                </div>
              )}
            </li>
          ))}
        </ol>
      )}
      {dirty && <div className="mt-3 flex justify-end">{saveBtn}</div>}

      {d.locked.length > 0 && (
        <>
          <h2 className="mb-2 mt-6 text-[16px]">Locked right now</h2>
          <ul className={list}>
            {d.locked.map((x) => (
              <li key={x.id} className="flex flex-wrap items-center gap-x-5 gap-y-1 px-4 py-2.5">
                <span className="min-w-[180px] flex-1 break-all">{x.email}<span className="block text-[13px] text-gray-500">{x.score} of {x.total} right, locked until {when(x.until)}</span></span>
                <button type="button" className={btn2} onClick={() => act(async () => { await api("/api/admin/quiz", { method: "DELETE", body: { id: x.id } }); return `${x.email} can try again now.`; })}>Unlock</button>
              </li>
            ))}
          </ul>
        </>
      )}
    </>
  );
}
