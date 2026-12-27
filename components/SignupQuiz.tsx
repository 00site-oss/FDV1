"use client";

import React, { useEffect, useRef, useState } from "react";
import Dialog from "./Dialog";

export type Quiz = { need: number; points: number; waitHours: number; questions: { id: string; text: string; options: { id: string; text: string }[] }[] };
export type QuizResult = { score: number; total: number; review: { text: string; right: boolean; answer: string; yours: string; explain: string }[] };

/** One question at a time. Answers are checked at the end. */
export function QuizWindow({ quiz, note, error, busy, onFinish, onClose }: { quiz: Quiz; note?: string; error: string; busy: boolean; onFinish: (a: Record<string, string>) => void; onClose: () => void }) {
  const [at, setAt] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => { if (at) heading.current?.focus(); }, [at]);
  const q = quiz.questions[at];
  const n = quiz.questions.length;
  const last = at === n - 1;

  return (
    <Dialog label="Welcome quiz" onClose={busy ? undefined : onClose}>
      <form onSubmit={(e) => { e.preventDefault(); if (!answers[q.id]) return; if (last) onFinish(answers); else setAt(at + 1); }}>
        <p className="pr-10 text-[13px] text-gray-600">Question {at + 1} of {n}</p>
        <div aria-hidden className="mt-2 h-1 overflow-hidden rounded-full bg-deep"><div className="h-full rounded-full bg-emerald-400 transition-[width]" style={{ width: `${((at + 1) / n) * 100}%` }} /></div>
        {note && <p role="status" className="mt-3 text-[13px] text-amber-300">{note}</p>}
        <h2 ref={heading} tabIndex={-1} id="quiz-q" className="mt-4 text-[18px] leading-snug outline-none">{q.text}</h2>
        <div role="radiogroup" aria-labelledby="quiz-q" className="mt-4 space-y-2">
          {q.options.map((o) => {
            const on = answers[q.id] === o.id;
            return (
              <label key={o.id} className={`flex min-h-[46px] cursor-pointer items-center gap-3 rounded-[3px] border px-3.5 py-2.5 leading-snug transition-colors focus-within:border-gold ${on ? "border-gold bg-panel-on" : "border-line bg-deep hover:border-field"}`}>
                <input type="radio" name={q.id} checked={on} onChange={() => setAnswers({ ...answers, [q.id]: o.id })} className="h-4 w-4 shrink-0 accent-[#FF8A1E]" />
                {o.text}
              </label>
            );
          })}
        </div>
        {error && <p role="alert" className="mt-3 text-[#FFB3BA]">{error}</p>}
        <div className="mt-5 flex items-center justify-between gap-3">
          <button type="button" disabled={!at || busy} onClick={() => setAt(at - 1)} className="py-2 pr-4 font-semibold text-gray-700 hover:text-ink disabled:invisible">Back</button>
          <button disabled={!answers[q.id] || busy} className="fd-btn px-7 py-2.5 text-[15px] disabled:opacity-50">{busy ? "Checking…" : last ? "Finish" : "Next"}</button>
        </div>
        {!at && (
          <p className="mt-4 border-t border-line pt-3 text-[13px] text-gray-600">
            You need {quiz.need} of {n} right to join{quiz.points > 0 && <>, and you&apos;ll start with {quiz.points.toLocaleString()} free points</>}.
            {quiz.waitHours > 0 && ` If you don't pass, you can try again in ${quiz.waitHours} hour${quiz.waitHours === 1 ? "" : "s"}.`}
          </p>
        )}
      </form>
    </Dialog>
  );
}

/** How it went, with the right answers. */
export function QuizResultWindow({ r, passed, points = 0, need = 0, wait, onDone }: { r: QuizResult; passed: boolean; points?: number; need?: number; wait?: string; onDone: () => void }) {
  return (
    <Dialog label={passed ? "Quiz passed" : "Quiz not passed"}>
      <h2 className="text-[20px] leading-tight">{passed ? "You passed. Welcome to FlyDollar!" : "Not enough right answers"}</h2>
      <p className="mt-2 text-gray-700">
        {r.score} of {r.total} right{passed ? "." : `, you needed ${need}.`} {!passed && (wait ? `You can try again in ${wait}.` : "You can try again now.")}
      </p>
      {passed && points > 0 && <p className="mt-3 font-head text-[32px] font-bold leading-none text-gold">+{points.toLocaleString()} <span className="text-[15px] font-semibold">points for you</span></p>}
      <button type="button" onClick={onDone} className="fd-btn mt-5 w-full py-2.5 text-[15px]">{passed ? "Start earning" : "Close"}</button>
      <details open={!passed} className="group mt-4 border-t border-line pt-3">
        <summary className="cursor-pointer font-semibold hover:text-gold">Answers</summary>
        <ol className="mt-1 divide-y divide-line">
          {r.review.map((x) => (
            <li key={x.text} className="py-3">
              <p className="font-semibold">{x.text}</p>
              <p className={`mt-1 ${x.right ? "text-gold" : "text-ink"}`}>{x.right ? "Right: " : "Right answer: "}{x.answer}</p>
              {!x.right && <p className="text-[13px] text-[#FFB3BA]">You chose: {x.yours}</p>}
              {x.explain && <p className="mt-1 text-[13px] text-gray-600">{x.explain}</p>}
            </li>
          ))}
        </ol>
      </details>
    </Dialog>
  );
}
