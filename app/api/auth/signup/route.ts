import bcrypt from "bcryptjs";
import { route, body, HttpError } from "@/lib/api";
import { tx, one } from "@/lib/db";
import { createSession } from "@/lib/auth";
import { checkAccount } from "@/lib/guard";
import { countryFromRequest } from "@/lib/country";
import { answersFit, grade, lockedUntil, needed, publicQuiz, quizSettings, recordFail, type Answers } from "@/lib/quiz";

export const dynamic = "force-dynamic";

/** What the sign-up form needs to know: is there a quiz, and is signing up locked for this visitor? */
export const GET = route(async (req) => {
  const s = await quizSettings();
  return {
    quiz: s.enabled ? { count: s.questions.length, need: needed(s), points: s.points } : null,
    lockedUntil: await lockedUntil(req, s),
  };
}, { public: true });

/**
 * Create an account. With the quiz on, the first call (without answers) checks the details and returns the questions;
 * the second call carries the answers and only creates the account when the quiz is passed.
 */
export const POST = route(async (req) => {
  const b = await body<{ email?: string; password?: string; name?: string; answers?: Answers }>(req);
  const email = (b.email ?? "").trim().toLowerCase();
  const password = b.password ?? "";
  const name = (b.name ?? "").trim().slice(0, 60) || null;
  if (!/^\S+@\S+\.\S+$/.test(email) || email.length > 254) throw new HttpError(400, "Enter a valid email address.");
  if (password.length < 6) throw new HttpError(400, "Password must be at least 6 characters.");
  if (await one("SELECT 1 FROM users WHERE email = $1", [email]))
    throw new HttpError(409, "An account with this email already exists.");

  const s = await quizSettings();
  const locked = await lockedUntil(req, s, email);
  if (locked) return { lockedUntil: locked };
  if (s.enabled) {
    if (!b.answers || typeof b.answers !== "object") return { quiz: publicQuiz(s) };
    if (!answersFit(s, b.answers)) return { quiz: publicQuiz(s), changed: true };
  }

  const hash = await bcrypt.hash(password, 10);
  const result = s.enabled ? grade(s, b.answers!) : null;
  const user = await tx(async (q) => {
    // one try at a time per email, so several guesses can't be sent at once
    await q("SELECT pg_advisory_xact_lock(hashtext($1))", [`quiz:${email}`]);
    const again = await lockedUntil(req, s, email, q);
    if (again) return { locked: again };
    if (result && !result.passed) {
      await recordFail(req, s, email, result.score, q);
      return null;
    }
    if ((await q("SELECT 1 FROM users WHERE email = $1", [email])).length) throw new HttpError(409, "An account with this email already exists.");
    const [u] = await q(
      "INSERT INTO users (email, name, password_hash, country) VALUES ($1,$2,$3,$4) RETURNING id, role",
      [email, name, hash, countryFromRequest(req)]
    );
    if (result) {
      await q("INSERT INTO quiz_attempts (passed, score, total) VALUES (true,$1,$2)", [result.score, result.total]);
      if (s.points) await q("INSERT INTO points_ledger (user_id, delta, reason, kind) VALUES ($1,$2,'Welcome quiz passed','bonus')", [u.id, s.points]);
    }
    return u;
  });
  if (!user) return { failed: { ...result, need: needed(s) }, lockedUntil: await lockedUntil(req, s, email) };
  if (user.locked) return { lockedUntil: user.locked };
  await checkAccount(user.id, req);
  await createSession(user.id);
  return { ok: true, role: user.role, ...(result && { passed: { ...result, points: s.points } }) };
}, { public: true });
