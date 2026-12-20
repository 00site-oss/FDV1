// Daily Account Score rule test. Needs a running server AND direct database access, because it
// moves tasks, visits and submissions onto past days instead of waiting.
//   BASE=http://localhost:3000 DATABASE_URL=postgres://... node scripts/daily-test.mjs
import assert from "node:assert/strict";
import pg from "pg";

const BASE = process.env.BASE ?? "http://localhost:3000";
const TZ = "America/Los_Angeles";
const db = new pg.Client({ connectionString: process.env.DATABASE_URL });
await db.connect();

function client() {
  let cookie = "";
  return async (path, body, method) => {
    const res = await fetch(BASE + path, {
      method: method ?? (body ? "POST" : "GET"),
      headers: { "Content-Type": "application/json", cookie },
      body: body ? JSON.stringify(body) : undefined,
    });
    const set = res.headers.get("set-cookie");
    if (set) cookie = set.split(";")[0];
    return { status: res.status, ...(await res.json().catch(() => ({}))) };
  };
}
const ok = (r, what) => assert.equal(r.status, 200, `${what}: ${r.status} ${r.error ?? ""}`);
const run = Date.now();
const admin = client(), u = client();
ok(await admin("/api/auth/login", { email: process.env.ADMIN_EMAIL ?? "admin@flydollar.test", password: process.env.ADMIN_PASSWORD ?? "admin123" }), "admin login");
ok(await u("/api/auth/signup", { email: `day${run}@t.co`, password: "secret1" }), "signup");
const uid = (await u("/api/me")).user.id;

// local noon, n days ago
const noon = (n) => `(((now() AT TIME ZONE '${TZ}')::date - ${n}) + time '12:00') AT TIME ZONE '${TZ}'`;
const task = { title: "daily", instructions: "Write hi", answerText: "hi", answerDrawing: [], timeLimitSeconds: 600 };
/** Admin posts a task "n days ago". */
const postOn = async (n) => {
  const id = (await admin("/api/admin/tasks", task)).id;
  await db.query(`UPDATE quizzes SET created_at = ${noon(n)}, expires_at = ${noon(n)} + interval '1 hour' WHERE id = $1`, [id]);
  return id;
};
/** User answers a task (text "hi" = 100%, "xyz" = Error), recorded as submitted n days ago. */
const answerOn = async (n, good = true) => {
  const id = (await admin("/api/admin/tasks", task)).id; // open now so it can be started
  const s = await u(`/api/tasks/${id}/start`, {});
  ok(s, "start");
  ok(await u(`/api/offers/${s.offer.id}/submit`, { text: good ? "hi" : "xyz" }), "submit");
  await db.query(`UPDATE offers SET submitted_at = ${noon(n)} WHERE id = $1`, [s.offer.id]);
  await db.query(`UPDATE quizzes SET created_at = ${noon(n)}, expires_at = ${noon(n)} + interval '1 hour' WHERE id = $1`, [id]);
};
const visitOn = (n) => db.query(`INSERT INTO user_activity (user_id, day) VALUES ($1, (now() AT TIME ZONE '${TZ}')::date - $2::int) ON CONFLICT DO NOTHING`, [uid, n]);
const startDay = (n) => db.query(`UPDATE users SET rule_start_day = (now() AT TIME ZONE '${TZ}')::date - $2::int WHERE id = $1`, [uid, n]);
const st = async () => (await u("/api/me")).standing;

// new user: starts today, nothing checked yet
let s = await st();
assert.deepEqual([s.accountScore, s.badDays, s.suspended, s.required], [100, 0, false, 2]);
assert.equal(s.today.loggedIn, true, "opening the app records today");

await startDay(10);
await postOn(12);                        // before the start day: ignored
await postOn(5);                         // day −5: didn't open the app → bad
await visitOn(4); await answerOn(4); await answerOn(4);                 // day −4: 2 correct → ok
await visitOn(3); await answerOn(3); await answerOn(3, false);          // day −3: 1 correct + 1 error → bad
await visitOn(2);                                                       // day −2: no tasks posted → not checked
await visitOn(1); await answerOn(1); await answerOn(1); await answerOn(1); await postOn(1); // day −1: 3 correct, skipped 1 → ok
s = await st();
assert.deepEqual(s.recent.map((d) => [d.loggedIn, d.correct, d.ok]), [[true, 3, true], [true, 1, false], [true, 2, true], [false, 0, false]]);
assert.deepEqual([s.badDays, s.accountScore], [2, 80], "2 bad days = 80");

// visiting a past day but doing nothing is still a bad day
await postOn(6); await visitOn(6);
assert.equal((await st()).badDays, 3);

// today is not judged until it ends
const today = (await admin("/api/admin/tasks", task)).id;
s = await st();
assert.equal(s.badDays, 3);
assert.equal(s.today.tasksPosted >= 1, true);
const t1 = await u(`/api/tasks/${today}/start`, {});
ok(await u(`/api/offers/${t1.offer.id}/submit`, { text: "hi" }), "today submit");
assert.equal((await st()).today.correct, 1);

// the admin looking at users doesn't count as the user opening the app
await db.query("DELETE FROM user_activity WHERE user_id = $1 AND day = (now() AT TIME ZONE $2)::date", [uid, TZ]);
const listed = (await admin("/api/admin/users")).users.find((x) => x.id === uid);
assert.deepEqual([listed.accountScore, listed.badDays], [70, 3]);
const { rows } = await db.query("SELECT 1 FROM user_activity WHERE user_id = $1 AND day = (now() AT TIME ZONE $2)::date", [uid, TZ]);
assert.equal(rows.length, 0);

// 10 bad days → suspended
await startDay(40);
for (let n = 30; n < 36; n++) await postOn(n);   // day −12 now counts too, plus 6 days with no visit → 10 bad days
s = await st();
assert.deepEqual([s.badDays, s.accountScore, s.suspended], [10, 0, true], "10 bad days = suspended");
const fresh = (await admin("/api/admin/tasks", task)).id;
assert.equal((await u(`/api/tasks/${fresh}/start`, {})).status, 403, "suspended users can't start tasks");

// appeal → approve → back to 100, only days after today count
ok(await u("/api/appeal", { message: "I was sick for a while, please restore." }), "appeal");
const ap = (await admin("/api/admin/appeals")).appeals.find((x) => x.user_id === uid);
ok(await admin(`/api/admin/appeals/${ap.id}/review`, { action: "approve" }), "approve");
s = await st();
assert.deepEqual([s.badDays, s.accountScore, s.suspended], [0, 100, false], "restored to 100");
ok(await u(`/api/tasks/${fresh}/start`, {}), "can start again");

await db.end();
console.log("DAILY TEST OK — all assertions passed");
