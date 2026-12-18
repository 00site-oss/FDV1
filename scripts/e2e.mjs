// End-to-end API test. Run against a running server: BASE=http://localhost:3120 node scripts/e2e.mjs
import assert from "node:assert/strict";
const BASE = process.env.BASE ?? "http://localhost:3000";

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
const admin = client(), a = client(), b = client(), anon = client();

ok(await admin("/api/auth/login", { email: "admin@flydollar.test", password: "admin123" }), "admin login");
assert.equal((await anon("/api/me")).status, 401);

// signup bonus
ok(await a("/api/auth/signup", { email: `a${run}@t.co`, password: "secret1" }), "signup a");
ok(await b("/api/auth/signup", { email: `b${run}@t.co`, password: "secret1" }), "signup b");
assert.equal((await a("/api/me")).points, 1, "signup bonus is 1 point");
assert.equal((await a("/api/auth/signup", { email: `a${run}@t.co`, password: "secret1" })).status, 409);
assert.equal((await a("/api/auth/login", { email: `a${run}@t.co`, password: "wrong" })).status, 401);

// permissions
assert.equal((await a("/api/admin/quizzes")).status, 403);
assert.equal((await a("/api/admin/quizzes", { title: "x" })).status, 403);

// admin creates a 5-question quiz (correct answer always option 0)
const questions = [1, 2, 3, 4, 5].map((n) => ({ prompt: `Q${n}?`, options: ["right", "wrong", "wrong2"], correctIndex: 0 }));
const created = await admin("/api/admin/quizzes", { title: `Quiz ${run}`, description: "d", rewardPoints: 1, timeLimitSeconds: 300, questions });
ok(created, "create quiz");
const qid = created.id;
assert.equal((await admin("/api/admin/quizzes", { title: "bad", questions: [] })).status, 400);

// user sees the card; no quiz until admin initiates
let list = await a("/api/quizzes");
const card = list.quizzes.find((q) => q.id === qid);
assert.ok(card && card.offer_id === null, "card visible, no offer yet");
assert.equal((await a(`/api/quizzes/${qid}`)).state, "waiting");

// admin initiates -> both users get an offer
const init = await admin(`/api/admin/quizzes/${qid}/initiate`, {});
ok(init, "initiate");
assert.ok(init.offered >= 2);
assert.equal((await admin(`/api/admin/quizzes/${qid}/initiate`, {})).offered, 0, "no duplicate offers");
const sa = await a(`/api/quizzes/${qid}`);
assert.equal(sa.state, "offered");
const offerA = sa.offer.id;
const offerB = (await b(`/api/quizzes/${qid}`)).offer.id;

// can't read questions before accepting; can't touch someone else's offer
assert.equal((await a(`/api/offers/${offerA}`)).status, 409);
assert.equal((await b(`/api/offers/${offerA}/respond`, { action: "accept" })).status, 409);

// A accepts, answers 4/5, submits
ok(await a(`/api/offers/${offerA}/respond`, { action: "accept" }), "accept");
assert.equal((await a(`/api/offers/${offerA}/respond`, { action: "accept" })).status, 409, "cannot respond twice");
const qs = await a(`/api/offers/${offerA}`);
ok(qs, "get questions");
assert.equal(qs.questions.length, 5);
assert.ok(!JSON.stringify(qs).includes("correct"), "answers never sent to client");
const sub = await a(`/api/offers/${offerA}/submit`, { answers: [0, 0, 0, 0, 1] });
ok(sub, "submit");
assert.deepEqual([sub.score, sub.total, sub.stars, sub.onTime], [4, 5, 4, true]);
assert.equal((await a(`/api/offers/${offerA}/submit`, { answers: [0, 0, 0, 0, 0] })).status, 409, "cannot submit twice");
assert.equal((await a("/api/me")).points, 2, "bonus 1 + quiz reward 1");

// B declines
ok(await b(`/api/offers/${offerB}/respond`, { action: "decline" }), "decline");

// profile for A: 100% everywhere, 4 stars -> 5pts, orders 1 -> 0pts  => 30+15+30+10+5+0 = 90
let pa = await a("/api/profile");
ok(pa, "profile");
let pts = Object.fromEntries(pa.rating.factors.map((f) => [f.key, f.points]));
assert.deepEqual(pts, { acceptance: 30, completion: 15, onTime: 30, quality: 10, rating: 5, orders: 0 });
assert.equal(pa.rating.overall, 90);
assert.equal(pa.rating.tierReached, 3);
// B: acceptance 0%, no completed quizzes => overall 0
const pb = await b("/api/profile");
assert.equal(pb.rating.factors[0].value, "0%");
assert.equal(pb.rating.overall, 0);

// admin flags A's submission -> quality 0% -> -10
ok(await admin(`/api/admin/offers/${offerA}/flag`, { flagged: true }), "flag");
pa = await a("/api/profile");
assert.equal(pa.rating.overall, 80);

// second round: A accepts then quits -> completion 50%
ok(await admin(`/api/admin/quizzes/${qid}/initiate`, {}), "initiate 2");
const o2 = (await a(`/api/quizzes/${qid}`)).offer.id;
ok(await a(`/api/offers/${o2}/respond`, { action: "accept" }), "accept 2");
ok(await a(`/api/offers/${o2}/quit`, {}), "quit");
pa = await a("/api/profile");
const comp = pa.rating.factors.find((f) => f.key === "completion");
assert.equal(comp.value, "50%");
// acceptance: accepted 2 of 2 answered = 100%
assert.equal(pa.rating.factors[0].value, "100%");

// admin views
const act = await admin("/api/admin/offers");
assert.ok(act.offers.length >= 3);
const us = await admin("/api/admin/users");
assert.ok(us.users.some((u) => u.email === `a${run}@t.co`));

console.log("E2E OK — all assertions passed");
