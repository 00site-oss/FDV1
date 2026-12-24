import crypto from "node:crypto";
import { cookies } from "next/headers";
import { one, query } from "./db";
import { requestNetwork } from "./guard";

/**
 * The quiz between the sign-up form and the account. Enough right answers create the account and give the welcome
 * points; otherwise signing up is locked for some hours. Everything is set in Admin → Sign-up quiz.
 */

export type Question = { id: string; text: string; options: { id: string; text: string }[]; correct: string; explain: string };
export type QuizSettings = { enabled: boolean; pass_pct: number; points: number; wait_hours: number; questions: Question[] };

const COOKIE = "fd_quiz"; // only set after a failed quiz, to keep the button locked on that device
const NETWORK_FAILS = 3; // this many failed quizzes on one connection lock it for everybody there

const Q = (id: string, text: string, options: string[], correct: number, explain: string): Question =>
  ({ id, text, options: options.map((t, i) => ({ id: `${id}${i}`, text: t })), correct: `${id}${correct}`, explain });

/** Used until the admin saves their own version. */
const DEFAULT_QUESTIONS: Question[] = [
  Q("quizfree", "Is FlyDollar free to join and use?", ["No, there is a monthly fee", "Yes, joining and completing surveys and offers is completely free", "Only the first week is free", "You need a credit card to start"], 1,
    "Joining, taking surveys, and completing offers is free. No credit card is required."),
  Q("quizworth", "How much is 1,000 points worth?", ["$0.10", "$0.50", "$1.00", "$5.00"], 2, "1,000 points = $1.00."),
  Q("quizmin", "What is the minimum number of points needed to cash out?", ["100 points", "250 points", "1,000 points", "5,000 points"], 1,
    "You can cash out starting from 250 points (e.g. Litecoin from $0.25 / 250 points). Amazon gift cards start from $2.00 (2,000 points)."),
  Q("quizearn", "How do you mainly earn points on FlyDollar?", ["By inviting friends only", "By completing surveys, trying apps and games, and finishing offers and tasks", "By watching long videos every day", "By depositing money first"], 1,
    "You earn by finishing surveys and offers from partners such as CPX Research (paid surveys), TimeWall (tasks, offers and quick jobs), and BitcoTasks (offers)."),
  Q("quizwhen", "When do points usually appear in your account?", ["Only at the end of the month", "Automatically once the partner confirms you completed the offer (usually within minutes)", "After you contact support", "Only after you reach 5,000 points"], 1,
    "Points are added automatically as soon as the partner confirms completion. Sometimes it can take longer. Partners can reverse points in cases of fraud or invalid answers."),
  Q("quizwho", "Who can join FlyDollar?", ["Anyone of any age", "Users 18 years or older", "Only people in the USA", "Only users with a bank account"], 1,
    "By joining you confirm you are 18 or over and agree to the Terms of Service and Privacy Policy."),
  Q("quizpaid", "How are cash-outs handled, other than instant gift cards?", ["Instantly and automatically", "They are checked and paid by hand", "Only once a year", "Through a third-party app only"], 1,
    "Go to the Cash out section, choose an available option, enter the payment details, and the request is checked and paid manually. Only gift cards marked Instant give you the code right away."),
];

export async function quizSettings(): Promise<QuizSettings> {
  const s = await one("SELECT enabled, pass_pct, points, wait_hours, questions FROM quiz_settings WHERE id = 1");
  const questions: Question[] = s?.questions ?? DEFAULT_QUESTIONS;
  return { enabled: !!s?.enabled && questions.length > 0, pass_pct: s?.pass_pct ?? 70, points: s?.points ?? 0, wait_hours: s?.wait_hours ?? 12, questions };
}

/** How many right answers are needed. */
export const needed = (s: QuizSettings) => Math.max(1, Math.ceil((s.questions.length * s.pass_pct) / 100 - 1e-9));

/** What the visitor gets: no right answers, options in random order. */
export function publicQuiz(s: QuizSettings) {
  return {
    need: needed(s), points: s.points, waitHours: s.wait_hours,
    questions: s.questions.map((q) => {
      const options = q.options.map((o) => ({ id: o.id, text: o.text }));
      for (let i = options.length - 1; i > 0; i--) { const j = crypto.randomInt(i + 1); [options[i], options[j]] = [options[j], options[i]]; }
      return { id: q.id, text: q.text, options };
    }),
  };
}

export type Answers = Record<string, string>;
/** Answers belong to the current questions (the admin may have changed them in the meantime). */
export const answersFit = (s: QuizSettings, a: Answers) => s.questions.every((q) => q.options.some((o) => o.id === a[q.id]));

export function grade(s: QuizSettings, a: Answers) {
  const review = s.questions.map((q) => ({
    text: q.text, right: a[q.id] === q.correct, explain: q.explain,
    answer: q.options.find((o) => o.id === q.correct)!.text, yours: q.options.find((o) => o.id === a[q.id])?.text ?? "",
  }));
  const score = review.filter((r) => r.right).length;
  return { score, total: review.length, passed: score >= needed(s), review };
}

type Run = typeof query;
/** Until when signing up is locked for this device, email or connection. null = open. */
export async function lockedUntil(req: Request, s: QuizSettings, email = "", q: Run = query): Promise<string | null> {
  if (!s.enabled || !s.wait_hours) return null;
  const [r] = await q(
    `WITH f AS (SELECT * FROM quiz_attempts WHERE NOT passed AND created_at > now() - make_interval(hours => $4))
     SELECT max(at) + make_interval(hours => $4) AS until FROM (
       SELECT max(created_at) AS at FROM f WHERE ($1 <> '' AND device = $1) OR ($2 <> '' AND email = $2)
       UNION ALL
       SELECT max(created_at) FROM f WHERE $3 <> '' AND network = $3 HAVING count(*) >= ${NETWORK_FAILS}
     ) x`,
    [cookies().get(COOKIE)?.value ?? "", email, requestNetwork(req), s.wait_hours]
  );
  return r?.until ? new Date(r.until).toISOString() : null;
}

/** Remember a failed quiz and lock this device. */
export async function recordFail(req: Request, s: QuizSettings, email: string, score: number, q: Run = query) {
  const device = cookies().get(COOKIE)?.value || crypto.randomUUID();
  await q("DELETE FROM quiz_attempts WHERE created_at < now() - interval '30 days'");
  await q("INSERT INTO quiz_attempts (passed, score, total, email, device, network) VALUES (false,$1,$2,$3,$4,$5)", [score, s.questions.length, email, device, requestNetwork(req)]);
  if (s.wait_hours) cookies().set(COOKIE, device, { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/", maxAge: s.wait_hours * 3600 });
}

const text = (v: unknown, max: number) => String(v ?? "").trim().slice(0, max);
const whole = (v: unknown, min: number, max: number, what: string) => {
  const n = Number(v);
  if (!Number.isInteger(n) || n < min || n > max) throw new Error(`${what} must be a whole number from ${min} to ${max.toLocaleString("en-US")}.`);
  return n;
};

/** Checks what the admin typed. Throws a message they can act on. */
export function cleanQuiz(b: any): QuizSettings {
  const seen = new Set<string>();
  const id = (v: unknown) => {
    let x = /^[a-z0-9]{4,24}$/.test(String(v)) ? String(v) : "";
    while (!x || seen.has(x)) x = crypto.randomBytes(6).toString("hex");
    seen.add(x);
    return x;
  };
  const list = Array.isArray(b?.questions) ? b.questions : [];
  if (list.length > 30) throw new Error("Use at most 30 questions.");
  const questions = list.map((q: any, i: number): Question => {
    const n = `Question ${i + 1}`;
    const t = text(q?.text, 300);
    if (!t) throw new Error(`${n} has no text.`);
    const raw = Array.isArray(q?.options) ? q.options : [];
    if (raw.length < 2 || raw.length > 6) throw new Error(`${n} needs 2 to 6 answers.`);
    let correct = "";
    const options = raw.map((o: any) => {
      const x = { id: id(o?.id), text: text(o?.text, 200) };
      if (!x.text) throw new Error(`${n} has an empty answer.`);
      if (o?.id === q.correct && !correct) correct = x.id;
      return x;
    });
    if (new Set(options.map((o: { text: string }) => o.text.toLowerCase())).size < options.length) throw new Error(`${n} has the same answer twice.`);
    if (!correct) throw new Error(`Mark the right answer for question ${i + 1}.`);
    return { id: id(q?.id), text: t, options, correct, explain: text(q?.explain, 600) };
  });
  const enabled = !!b?.enabled;
  if (enabled && !questions.length) throw new Error("Add at least one question, or switch the quiz off.");
  return {
    enabled, questions,
    pass_pct: whole(b?.pass_pct, 1, 100, "The passing score"),
    points: whole(b?.points, 0, 10000, "Welcome points"),
    wait_hours: whole(b?.wait_hours, 0, 168, "The waiting time"),
  };
}
