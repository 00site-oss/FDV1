// Missed-task / Account Score test. Needs a running server AND direct database access, because it
// moves task closing times into the past instead of waiting an hour.
//   BASE=http://localhost:3000 DATABASE_URL=postgres://... node scripts/skips-test.mjs
import assert from "node:assert/strict";
import pg from "pg";

const BASE = process.env.BASE ?? "http://localhost:3000";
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
const admin = client(), u = client(), late = client();
ok(await admin("/api/auth/login", { email: process.env.ADMIN_EMAIL ?? "admin@flydollar.test", password: process.env.ADMIN_PASSWORD ?? "admin123" }), "admin login");
ok(await u("/api/auth/signup", { email: `s${run}@t.co`, password: "secret1" }), "signup");

const task = { title: "skip test", description: "", instructions: "Write hi", answerText: "hi", answerDrawing: [], timeLimitSeconds: 600 };
const make = async () => (await admin("/api/admin/tasks", task)).id;
const close = (ids) => db.query("UPDATE quizzes SET expires_at = now() - interval '1 minute' WHERE id = ANY($1)", [ids]);
const standing = async (c) => (await c("/api/me")).standing;

assert.deepEqual(await standing(u), { skips: 0, accountScore: 100, suspended: false, maxSkips: 10 });

// 3 tasks: the user does one, ignores two → 2 missed, Account Score 80
const [t1, t2, t3] = [await make(), await make(), await make()];
ok(await u(`/api/tasks/${t1}/start`, {}), "start t1");
const o1 = (await u(`/api/tasks/${t1}`)).offer.id;
ok(await u(`/api/offers/${o1}/submit`, { text: "hi" }), "submit t1");
await close([t1, t2, t3]);
assert.deepEqual(await standing(u), { skips: 2, accountScore: 80, suspended: false, maxSkips: 10 });
assert.equal((await u(`/api/tasks/${t2}/start`, {})).status, 409, "closed task can't be started");
assert.equal((await u(`/api/tasks/${t2}`)).state, "closed");
assert.ok(!(await u("/api/tasks")).tasks.some((t) => t.id === t2), "closed tasks leave the list");

// tasks added before a user joined don't count for them
ok(await late("/api/auth/signup", { email: `l${run}@t.co`, password: "secret1" }), "signup late");
assert.equal((await standing(late)).skips, 0, "earlier tasks don't count");

// archiving a task before it closes doesn't count as missed
const t4 = await make();
ok(await admin(`/api/admin/tasks/${t4}/archive`, { archived: true }), "archive");
await close([t4]);
await db.query("UPDATE quizzes SET archived_at = now() - interval '2 minutes' WHERE id = $1", [t4]); // archived before it closed
assert.equal((await standing(u)).skips, 2, "archived early = not missed");

// leaving a started task is an Error for the Overall Score, not a missed task
const t5 = await make();
ok(await u(`/api/tasks/${t5}/start`, {}), "start t5");
ok(await u(`/api/offers/${(await u(`/api/tasks/${t5}`)).offer.id}/quit`, {}), "quit t5");
await close([t5]);
assert.equal((await standing(u)).skips, 2);

// admin sees missed counts
const at = (await admin("/api/admin/tasks")).tasks.find((t) => t.id === t2);
assert.ok(at.expired && at.missed >= 1);

// 8 more missed → 10 → suspended
const more = [];
for (let i = 0; i < 7; i++) more.push(await make());
await close(more);
assert.deepEqual(await standing(u), { skips: 9, accountScore: 10, suspended: false, maxSkips: 10 }, "9 missed: not yet");
const last = await make();
await close([last]);
const s10 = await standing(u);
assert.deepEqual(s10, { skips: 10, accountScore: 0, suspended: true, maxSkips: 10 }, "10 missed = suspended");
const open = await make();
assert.equal((await u(`/api/tasks/${open}/start`, {})).status, 403, "suspended users can't start tasks");
assert.equal((await u(`/api/tasks/${open}`)).suspended, true);
const users = (await admin("/api/admin/users")).users;
assert.ok(users.some((x) => x.email === `s${run}@t.co` && x.suspended && x.accountScore === 0));

// appeal → approve → Account Score back to 100
assert.equal((await u("/api/appeal", { message: "short" })).status, 400);
ok(await u("/api/appeal", { message: "I was travelling, sorry — please restore." }), "appeal");
assert.equal((await u("/api/profile")).appeal.status, "pending");
const ap = (await admin("/api/admin/appeals")).appeals.find((x) => x.email === `s${run}@t.co`);
ok(await admin(`/api/admin/appeals/${ap.id}/review`, { action: "approve" }), "approve");
assert.deepEqual(await standing(u), { skips: 0, accountScore: 100, suspended: false, maxSkips: 10 }, "restored to 100");
ok(await u(`/api/tasks/${open}/start`, {}), "can start again");

await db.end();
console.log("SKIPS TEST OK — all assertions passed");
