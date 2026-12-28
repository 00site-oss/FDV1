// End-to-end API test. Run against a server: BASE=http://localhost:3000 node scripts/e2e.mjs
// Uses the admin from ADMIN_EMAIL / ADMIN_PASSWORD (defaults below for local testing).
import assert from "node:assert/strict";
import crypto from "node:crypto";

const BASE = process.env.BASE ?? "http://localhost:3000";
const run = Date.now();
const md5 = (s) => crypto.createHash("md5").update(s).digest("hex");
const sha256 = (s) => crypto.createHash("sha256").update(s).digest("hex");

function client(extra = {}) {
  let cookie = "";
  const call = async (path, body, method) => {
    const res = await fetch(BASE + path, {
      method: method ?? (body ? "POST" : "GET"),
      headers: { "Content-Type": "application/json", cookie, ...extra },
      body: body ? JSON.stringify(body) : undefined,
    });
    const set = res.headers.get("set-cookie");
    if (set) cookie = set.split(";")[0];
    return { status: res.status, ...(await res.json().catch(() => ({}))) };
  };
  call.raw = (path) => fetch(BASE + path, { headers: { cookie } });
  call.form = async (path, form) => {
    const res = await fetch(BASE + path, { method: "POST", headers: { cookie }, body: form });
    return { status: res.status, ...(await res.json().catch(() => ({}))) };
  };
  return call;
}
const ok = (r, what) => assert.equal(r.status, 200, `${what}: ${r.status} ${r.error ?? ""}`);
const pb = async (slug, params, init = {}) => {
  const res = await fetch(`${BASE}/api/postback/${slug}?${new URLSearchParams(params)}`, init);
  return { status: res.status, text: await res.text() };
};

const admin = client(), a = client(), b = client();
ok(await admin("/api/auth/login", { email: process.env.ADMIN_EMAIL ?? "admin@flydollar.test", password: process.env.ADMIN_PASSWORD ?? "admin123" }), "admin login");
// new members are Silver: no rank extra until the rank tests, so the points below stay simple
ok(await admin("/api/admin/ranks", { bonus: [0, 0, 0], sunday: [0, 0, 0], codes_from: 0, preview_from: 4 }, "PUT"), "no rank benefits");
// cash-outs without a game card until its own tests at the end
const VGC = { enabled: true, activation: [1000, 1000, 200, 0], renewal: 250 };
ok(await admin("/api/admin/cards", { ...VGC, enabled: false }, "PUT"), "no game cards");
// --- quiz before sign-up ---
{
  const start = (await admin("/api/admin/quiz")).settings;
  const { settings: q0 } = await admin("/api/admin/quiz");
  const base = { ...q0, enabled: true, pass_pct: 70, points: 100, wait_hours: 12 };
  ok(await admin("/api/admin/quiz", base, "PUT"), "quiz on");
  const right = Object.fromEntries(base.questions.map((q) => [q.id, q.correct]));
  const wrong = (n) => ({ ...right, ...Object.fromEntries(base.questions.slice(0, n).map((q) => [q.id, q.options.find((o) => o.id !== q.correct).id])) });
  const total = base.questions.length, need = Math.ceil(total * 0.7);
  const form = (tag) => ({ email: `quiz${tag}${run}@t.co`, password: "secret1" });

  const v = client();
  assert.equal((await v("/api/admin/quiz")).status, 401);
  assert.deepEqual((await v("/api/auth/signup")).quiz, { count: total, need, points: 100 });
  const first = await v("/api/auth/signup", form("p"));
  assert.equal(first.quiz.questions.length, total);
  assert.ok(!/correct|explain/.test(JSON.stringify(first)), "right answers aren't sent along");
  assert.equal((await v("/api/me")).status, 401, "no account yet");
  assert.ok((await v("/api/auth/signup", { ...form("p"), answers: { nope: "x" } })).changed, "old questions: ask again, no fail");
  const pass = await v("/api/auth/signup", { ...form("p"), answers: wrong(total - need) }); // just enough
  assert.deepEqual([pass.ok, pass.passed.score, pass.passed.points], [true, need, 100]);
  assert.deepEqual([(await v("/api/me")).points, (await v("/api/me")).earned], [100, 0], "welcome points, not counted for chat");
  assert.equal((await v("/api/logs?show=mine")).logs[0].what, "Welcome quiz");
  assert.equal((await v("/api/auth/signup", { ...form("p"), answers: right })).status, 409, "only once");

  const f = client();
  const miss = await f("/api/auth/signup", { ...form("f"), answers: wrong(total - need + 1) }); // one too few
  assert.equal(miss.failed.score, need - 1); assert.ok(miss.failed.review.every((x) => x.explain !== undefined));
  assert.ok(Math.abs(Date.parse(miss.lockedUntil) - Date.now() - 12 * 3600e3) < 60000, "12 hours");
  assert.equal((await f("/api/me")).status, 401);
  assert.ok((await f("/api/auth/signup")).lockedUntil, "the button is locked");
  for (const [who, tag] of [[f, "other"], [client(), "f"]]) {
    const again = await who("/api/auth/signup", { ...form(tag), answers: right });
    assert.ok(again.lockedUntil && !again.ok, `locked by device and by email (${tag})`);
  }
  const n = () => `9.${1 + (run % 250)}.${1 + Math.floor(Math.random() * 250)}.7`, ip = n();
  for (let i = 0; i < 3; i++) {
    const c = client({ "x-forwarded-for": ip });
    assert.equal((await c("/api/auth/signup")).lockedUntil, null, "one or two fails don't lock others there");
    await c("/api/auth/signup", { ...form(`n${i}`), answers: wrong(total) });
  }
  assert.ok((await client({ "x-forwarded-for": ip })("/api/auth/signup")).lockedUntil, "three do");
  const many = await Promise.all([1, 2, 3, 4].map(() => client()("/api/auth/signup", { ...form("b"), answers: wrong(total) })));
  assert.equal(many.filter((x) => x.failed).length, 1, "one try at a time");

  const lock = (await admin("/api/admin/quiz")).locked.find((x) => x.email === form("f").email);
  assert.equal((await v("/api/admin/quiz", { id: lock.id }, "DELETE")).status, 403);
  ok(await admin("/api/admin/quiz", { id: lock.id }, "DELETE"), "unlock");
  ok(await f("/api/auth/signup", { ...form("f"), answers: right }), "can try again");
  assert.equal((await f("/api/me")).points, 100);

  for (const bad of [{ pass_pct: 0 }, { points: -5 }, { points: 1.5 }, { wait_hours: 999 }, { questions: [] }, { questions: [{ text: "x", options: [{ id: "a", text: "1" }], correct: "a" }] }, { questions: [{ text: "x", options: [{ id: "a", text: "1" }, { id: "b", text: "2" }], correct: "c" }] }])
    assert.equal((await admin("/api/admin/quiz", { ...base, ...bad }, "PUT")).status, 400, JSON.stringify(bad));
  ok(await admin("/api/admin/quiz", { ...base, points: 0, questions: [{ text: "2 + 2?", options: [{ id: "x", text: "4" }, { id: "y", text: "5" }], correct: "x", explain: "" }] }, "PUT"), "own question");
  const own = (await admin("/api/admin/quiz")).settings.questions[0], z = client();
  assert.equal((await z("/api/auth/signup", form("z"))).quiz.questions[0].text, "2 + 2?");
  ok(await z("/api/auth/signup", { ...form("z"), answers: { [own.id]: own.correct } }), "pass own quiz");
  assert.equal((await z("/api/me")).points, 0, "0 welcome points");
  ok(await admin("/api/admin/quiz", { ...start, enabled: false }, "PUT"), "off for the rest of the tests");
  assert.deepEqual([(await client()("/api/auth/signup")).quiz, (await client()("/api/auth/signup")).lockedUntil], [null, null]);
}
ok(await a("/api/auth/signup", { email: `a${run}@t.co`, password: "secret1", name: "Alice" }), "signup a");
ok(await b("/api/auth/signup", { email: `b${run}@t.co`, password: "secret1" }), "signup b");
const A = (await a("/api/me")).user.id, B = (await b("/api/me")).user.id;
assert.deepEqual([(await a("/api/me")).points, (await a("/api/me")).earned], [0, 0]);

// old task system is gone
for (const p of ["/api/tasks", "/api/admin/tasks", "/api/wallet/convert"]) assert.equal((await admin(p)).status, 404, `${p} removed`);

// ---- configure the ready-made TimeWall and CPX settings ----
const walls = (await admin("/api/admin/offerwalls")).offerwalls;
const tw = walls.find((w) => w.slug === "timewall"), cpx = walls.find((w) => w.slug === "cpx");
assert.ok(tw && cpx, "presets exist");
assert.equal((await a("/api/admin/offerwalls")).status, 403, "users can't see admin settings");
for (const w of walls) ok(await admin(`/api/admin/offerwalls/${w.id}`, w.slug === "timewall" || w.slug === "cpx" ? { enabled: false, app_id: "" } : { enabled: false }, "PATCH"), "reset");
assert.equal((await a("/api/offerwalls")).offerwalls.length, 0, "nothing live before setup");
assert.equal((await admin(`/api/admin/offerwalls/${tw.id}`, { enabled: true }, "PATCH")).status, 400, "can't switch on without app id");
ok(await admin(`/api/admin/offerwalls/${tw.id}`, { app_id: "OID123", secret: "tw_secret", enabled: true }, "PATCH"), "timewall on");
ok(await admin(`/api/admin/offerwalls/${cpx.id}`, { app_id: "456", secret: "cpx_secret", enabled: true }, "PATCH"), "cpx on");
assert.equal((await admin(`/api/admin/offerwalls/${cpx.id}`, { iframe_url: "http://x" }, "PATCH")).status, 400, "https only");

const live = (await a("/api/offerwalls")).offerwalls;
assert.deepEqual(live.map((w) => w.slug).sort(), ["cpx", "timewall"]);
assert.ok(!JSON.stringify(live).includes("secret"), "no secrets to users");
const cpxUrl = (await a("/api/offerwalls/cpx")).url;
assert.ok(cpxUrl.startsWith("https://offers.cpx-research.com/index.php?app_id=456&ext_user_id=" + A), cpxUrl);
assert.ok(cpxUrl.includes(`secure_hash=${md5(`${A}-cpx_secret`)}`), "cpx link signed");
assert.ok(!cpxUrl.includes("cpx_secret"));
assert.equal((await a("/api/offerwalls/timewall")).url, `https://timewall.io/users/login?oid=OID123&uid=${A}`);
assert.equal((await admin("/api/offerwalls/cpx")).status, 403, "admins don't open walls");

// ---- TimeWall postbacks ----
const twp = (user, txn, revenue, amount, type = "credit", secret = "tw_secret") => ({
  userID: String(user), transactionID: txn, revenue: String(revenue), currencyAmount: String(amount), type,
  hash: sha256(`${user}${revenue}${secret}`),
});
let r = await pb("timewall", twp(A, `t1-${run}`, "0.3", "300"));
assert.deepEqual([r.status, r.text], [200, "OK"], "timewall credit");
assert.equal((await a("/api/me")).points, 300);
r = await pb("timewall", twp(A, `t1-${run}`, "0.3", "300"));
assert.deepEqual([r.status, r.text], [200, "DUP"], "repeat ignored");
assert.equal((await a("/api/me")).points, 300);
assert.equal((await pb("timewall", twp(A, `t2-${run}`, "0.3", "300", "credit", "wrong"))).status, 403, "bad signature refused");
// TimeWall signs userID+revenue only, so points above revenue × 1000 are refused
assert.equal((await pb("timewall", { ...twp(A, `t3-${run}`, "0.3", "300"), currencyAmount: "99999" })).status, 403, "inflated points refused");
assert.equal((await a("/api/me")).points, 300);
ok(await admin(`/api/admin/users/${A}`, { adjust: 50, reason: "bonus" }, "PATCH"), "admin adjust");
assert.equal((await a("/api/admin/users")).status, 403);
ok(await admin(`/api/admin/users/${A}`, { adjust: -50, reason: "undo bonus" }, "PATCH"), "admin adjust back");
assert.equal((await a("/api/me")).points, 300);
assert.equal((await pb("timewall", twp(999999, `t4-${run}`, "0.1", "100"))).status, 404, "unknown user");
assert.equal((await pb("nope", { a: "1" })).status, 404, "unknown wall");
assert.equal((await pb("timewall", { ...twp(A, `t5-${run}`, "0.1", "100"), transactionID: "" })).status, 400, "missing txn");

// ---- CPX postbacks (POST form also works) ----
const cpxp = (user, txn, amount, status = "1", secret = "cpx_secret") => ({
  status, trans_id: txn, user_id: String(user), amount_local: String(amount), amount_usd: String(amount / 1000), hash: md5(`${txn}-${secret}`),
});
const body = new URLSearchParams(cpxp(A, `c1-${run}`, 250));
r = await fetch(`${BASE}/api/postback/cpx`, { method: "POST", body, headers: { "content-type": "application/x-www-form-urlencoded" } });
assert.equal(r.status, 200, "cpx credit via POST");
assert.deepEqual([(await a("/api/me")).points, (await a("/api/me")).earned], [550, 550]);

// ---- chat is for Silver and higher ----
const ca = client();
ok(await ca("/api/auth/signup", { email: `chat${run}@t.co`, password: "secret1", name: "Alice" }), "signup chat");
const CA = (await ca("/api/me")).user.id;
for (let i = 0; i < 5; i++) await pb("cpx", cpxp(CA, `ca${i}-${run}`, 1)); // 50 + 5 = Silver
let ch = await ca("/api/chat");
assert.deepEqual([ch.unlocked, ch.canPost], [true, true]);
ok(await ca("/api/chat", { body: "hello everyone" }), "a posts");
assert.equal((await ca("/api/chat", { body: "again" })).status, 429, "rate limit");
assert.equal((await ca("/api/chat", { body: "x".repeat(301) })).status, 400);
{
  const nr = client();
  ok(await nr("/api/auth/signup", { email: `nr${run}@t.co`, password: "secret1" }), "signup no rank");
  const NR = (await nr("/api/me")).user.id;
  ch = await nr("/api/chat");
  assert.deepEqual([ch.unlocked, ch.canPost, ch.score, ch.messages.length], [false, false, 50, 0], "new member, no rank: closed, sees nothing");
  assert.equal((await nr("/api/chat", { body: "hi" })).status, 403);
  for (let i = 0; i < 5; i++) { assert.equal((await nr("/api/chat")).unlocked, false); await pb("cpx", cpxp(NR, `nr${i}-${run}`, 1)); }
  assert.equal((await nr("/api/chat")).unlocked, true, "opens at Silver, 55");
  ok(await nr("/api/chat", { body: "back" }), "posts");
  await pb("cpx", cpxp(NR, `nr0-${run}`, 1, "2"));
  assert.equal((await nr("/api/chat")).unlocked, false, "a chargeback can close it again");
}
const adminChat = await admin("/api/chat");
const myMsg = adminChat.messages.find((m) => m.body === "hello everyone");
assert.ok(myMsg && myMsg.name === "Alice");
ok(await admin("/api/chat", { body: "Welcome!" }), "admin posts");
ok(await admin(`/api/chat/${myMsg.id}`, undefined, "DELETE"), "admin deletes");
assert.notEqual((await ca(`/api/chat/${myMsg.id}`, undefined, "DELETE")).status, 200, "users can't delete it");
ch = await ca(`/api/chat?after=${myMsg.id - 1}`);
assert.ok(ch.removed.includes(myMsg.id) && !ch.messages.some((m) => m.id === myMsg.id), "deleted message removed");
ok(await admin(`/api/admin/users/${CA}`, { chat_muted: true }, "PATCH"), "mute");
await new Promise((res) => setTimeout(res, 3100));
assert.equal((await ca("/api/chat", { body: "muted?" })).status, 403, "muted can't post");
ok(await admin(`/api/admin/users/${CA}`, { chat_muted: false }, "PATCH"), "unmute");

// ---- member card in chat, and hiding it ----
{
  const see = client(), no = client();
  ok(await see("/api/auth/signup", { email: `see${run}@t.co`, password: "secret1", name: "Seer" }), "signup see");
  ok(await no("/api/auth/signup", { email: `nope${run}@t.co`, password: "secret1" }), "signup nope");
  const SEE = (await see("/api/me")).user.id;
  for (let i = 0; i < 5; i++) await pb("cpx", cpxp(SEE, `see${i}-${run}`, 1));
  assert.equal((await see(`/api/members/${CA}`)).status, 404, "her only message was deleted");
  await new Promise((res) => setTimeout(res, 3100)); ok(await ca("/api/chat", { body: "card test" }), "posts again");
  const card = await see(`/api/members/${CA}`);
  assert.deepEqual([card.score, card.completed, card.earned, card.active, card.days, card.hidden], [55, 5, 5, 0, 0, false]);
  assert.ok(!JSON.stringify(card).includes("@") && !("counts" in card), "nothing private");
  assert.equal((await no(`/api/members/${CA}`)).status, 403, "no rank, no cards"); assert.equal((await client()(`/api/members/${CA}`)).status, 401);
  assert.equal((await see(`/api/members/${SEE}`)).status, 404, "never wrote in chat");
  const own = (await admin("/api/me")).user.id; assert.deepEqual((await see(`/api/members/${own}`)).owner, true);
  const name = async (c) => (await c("/api/logs?show=earned")).logs.find((l) => l.name === "Alice" || l.name === "A***")?.name;
  await pb("cpx", cpxp(CA, `cahide-${run}`, 7));
  assert.equal(await name(see), "Alice");
  assert.equal((await ca("/api/profile", { hidden: "yes" }, "PATCH")).status, 400);
  ok(await ca("/api/profile", { hidden: true }, "PATCH"), "hide"); assert.equal((await ca("/api/profile")).hidden, true);
  const h = await see(`/api/members/${CA}`); assert.deepEqual([h.hidden, h.score, h.earned], [true, undefined, undefined], "hidden from members");
  assert.equal((await ca(`/api/members/${CA}`)).score, 56, "she sees her own"); assert.equal((await admin(`/api/members/${CA}`)).score, 56, "the owner too");
  assert.deepEqual([await name(see), await name(ca), await name(admin)], ["A***", "Alice", "Alice"], "short name in the logs");
  ok(await ca("/api/profile", { hidden: false }, "PATCH"), "show"); assert.equal(await name(see), "Alice");
}

// ---- chat shows country flag, rank and online count ----
{
  const chk = await ca("/api/chat");
  assert.ok(chk.online >= 1, "online count");
  assert.ok(chk.messages.length && chk.messages.every((m) => [0, 1, 2, 3].includes(m.tier) && !("level" in m) && !("counts" in m) && "country" in m), "messages have rank + country");
  const de = client({ "cf-ipcountry": "DE" });
  ok(await de("/api/auth/signup", { email: `de${run}@t.co`, password: "secret1" }), "signup with country header");
  assert.equal((await de("/api/me")).user.country, "de", "country from header");
  assert.notEqual((await de("/api/profile", { country: "SE" }, "PATCH")).status, 200, "users can't change country");
  assert.equal((await de("/api/profile")).user.country, "de");
  const deId = (await de("/api/me")).user.id;
  ok(await admin(`/api/admin/users/${deId}`, { country: "SE" }, "PATCH"), "admin sets country");
  assert.equal((await de("/api/profile")).user.country, "se");
  assert.equal((await admin(`/api/admin/users/${deId}`, { country: "<script>" }, "PATCH")).status, 400, "bad country rejected");
}

// ---- CPX reversal takes the points back ----
r = await pb("cpx", cpxp(A, `c1-${run}`, 250, "2"));
assert.deepEqual([r.status, r.text], [200, "OK"], "reversal");
assert.deepEqual([(await a("/api/me")).points, (await a("/api/me")).earned], [300, 300]);
assert.equal((await pb("cpx", cpxp(A, `c1-${run}`, 250, "2"))).text, "DUP", "repeat reversal ignored");
// TimeWall chargeback for an earlier credit
r = await pb("timewall", twp(A, `t1-${run}`, "0.3", "-300", "chargeback"));
assert.equal(r.status, 200);
assert.equal((await a("/api/me")).points, 0);

// ---- rank ----
{
  const k = client(), o = client();
  ok(await k("/api/auth/signup", { email: `rank${run}@t.co`, password: "secret1" }), "signup rank");
  ok(await o("/api/auth/signup", { email: `rank2${run}@t.co`, password: "secret1" }), "signup rank 2");
  const K = (await k("/api/me")).user.id;
  const rank = async () => { const x = (await k("/api/profile")).rank; return [x.score, x.credited.rate, x.credited.points, x.completion.rate, x.completion.points, x.quality.rate, x.quality.points]; };
  const visit = (c, slug, id, closed) => c(`/api/offerwalls/${slug}/visit`, { id, closed });
  const v1 = `visit-${run}-1`, v2 = `visit-${run}-2`;
  assert.deepEqual(await rank(), [50, 0, 0, 100, 30, 100, 20], "new member");
  assert.deepEqual((await k("/api/profile")).rank.missing, { rate: 0, days: 0, active: 0 }, "nothing missed on the first day");
  ok(await visit(k, "cpx", v1), "opens cpx");
  await pb("cpx", cpxp(K, `k1-${run}`, 10));
  assert.deepEqual(await rank(), [51, 1, 1, 100, 30, 100, 20], "credited while inside");
  await pb("cpx", cpxp(K, `k1-${run}`, 10));
  await pb("timewall", twp(K, `k2-${run}`, "0.01", "10", "credit"));
  assert.deepEqual(await rank(), [52, 2, 2, 100, 30, 100, 20], "another offerwall than the open one; repeats don't count");
  ok(await visit(o, "cpx", v1, true), "someone else can't close it");
  await pb("cpx", cpxp(K, `k3-${run}`, 10));
  // goes back early 6 times, so staying counts one by one
  for (let i = 0; i < 6; i++) { ok(await visit(k, "timewall", `${v1}-${i}`)); ok(await k("/api/offerwalls/timewall/visit", { id: `${v1}-${i}`, closed: true, back: true }), "back"); }
  assert.deepEqual((await rank()).slice(3, 5), [96, 26], "2 stayed, 6 went back");
  ok(await visit(k, "cpx", v2), "second tab"); ok(await visit(k, "cpx", v1, true), "closes one");
  await pb("cpx", cpxp(K, `k4-${run}`, 10));
  assert.deepEqual((await rank()).slice(3, 5), [97, 27], "still open in the other tab");
  ok(await visit(k, "cpx", v2, true), "closes the last");
  await pb("cpx", cpxp(K, `k5-${run}`, 10));
  assert.deepEqual(await rank(), [52, 5, 5, 97, 27, 100, 20], "closed: no completion point");
  await pb("cpx", cpxp(K, `k5-${run}`, 10, "2"));
  assert.deepEqual(await rank(), [51, 5, 5, 97, 27, 99, 19], "chargeback");
  assert.equal((await visit(k, "cpx", "x")).status, 400);
  assert.equal((await visit(client(), "cpx", v1)).status, 401);
  ok(await visit(k, "cpx", v1), "opens again");
  for (let i = 0; i < 50; i++) await pb("cpx", cpxp(K, `kk${i}-${run}`, 1));
  assert.deepEqual(await rank(), [99, 55, 50, 100, 30, 99, 19], "each part has its maximum");
}

// ---- rank benefits ----
{
  const D = { bonus: [5, 15, 30], sunday: [0, 0, 100], codes_from: 2, preview_from: 3 };
  const put = (x) => admin("/api/admin/ranks", { ...D, ...x }, "PUT");
  ok(await put({}), "defaults");
  for (const bad of [{ bonus: [5, 15] }, { bonus: [5, 15, 101] }, { bonus: [-1, 0, 0] }, { sunday: [0, 0, 1.5] }, { codes_from: 4 }, { preview_from: 0 }]) assert.equal((await put(bad)).status, 400, JSON.stringify(bad));
  const k = client(), low = client();
  ok(await k("/api/auth/signup", { email: `perk${run}@t.co`, password: "secret1" }), "signup perk");
  ok(await low("/api/auth/signup", { email: `perk2${run}@t.co`, password: "secret1" }), "signup low");
  for (const c of [k, client()]) assert.ok([401, 403].includes((await c("/api/admin/ranks")).status), "admin only");
  assert.equal((await k("/api/admin/ranks", D, "PUT")).status, 403);
  const K = (await k("/api/me")).user.id;
  const pts = async () => (await k("/api/me")).points, same = (x, y, what) => assert.ok(Math.abs(x - y) < 0.005, `${what}: ${x} is not ${y}`);
  const prof = async () => await k("/api/profile");
  const visit = (id, x = {}) => k("/api/offerwalls/cpx/visit", { id, ...x });
  let n = 0;
  const credit = async (amount) => { const t = `pk${n++}-${run}`; assert.equal((await pb("cpx", cpxp(K, t, amount))).status, 200); return t; };

  // going back: -1% unless something was credited while it was open
  const v = `perk-${run}-`;
  ok(await visit(v + 1)); ok(await visit(v + 1, { closed: true, back: true }));
  assert.equal((await prof()).rank.completion.rate, 99, "went back");
  ok(await visit(v + 1, { closed: true, back: true })); assert.equal((await prof()).rank.completion.rate, 99, "counted once");
  ok(await visit(v + 2)); ok(await visit(v + 2, { closed: true })); assert.equal((await prof()).rank.completion.rate, 99, "closing the tab costs nothing");
  for (let i = 0; i < 7; i++) { ok(await visit(`${v}b${i}`)); ok(await visit(`${v}b${i}`, { closed: true, back: true })); }
  let rk = (await prof()).rank;
  assert.deepEqual([rk.completion.rate, rk.completion.points, rk.score, rk.tier], [92, 22, 42, 0], "8 times back: below Silver");
  // below 90%: for the admin to review, never automatic
  const au = async () => (await admin("/api/admin/users")).users.find((x) => x.id === K);
  assert.deepEqual([(await k("/api/me")).completion, (await au()).completion], [92, 92]);
  for (let i = 0; i < 3; i++) { ok(await visit(`${v}c${i}`)); ok(await visit(`${v}c${i}`, { closed: true, back: true })); }
  assert.deepEqual([(await k("/api/me")).completion, (await k("/api/me")).banned, (await au()).completion], [89, false, 89], "warned, not suspended");
  assert.equal((await k(`/api/admin/users/${K}`, { reset_completion: true }, "PATCH")).status, 403);
  ok(await admin(`/api/admin/users/${K}`, { reset_completion: true }, "PATCH"), "reset"); assert.equal((await k("/api/me")).completion, 100);
  for (let i = 0; i < 4; i++) await credit(20);
  assert.equal((await prof()).rank.tier, 0, "54: not yet");
  await credit(20);
  assert.deepEqual([(await prof()).rank.score, await pts()], [55, 100], "the offer that reaches Silver has no extra yet");
  const sv = await credit(100);
  assert.equal(await pts(), 205, "Silver +5%");
  assert.equal((await k("/api/me")).earned, 200, "extra doesn't count as earned");
  assert.equal((await pb("cpx", cpxp(K, sv, 100))).text, "DUP"); assert.equal(await pts(), 205, "extra once");
  ok(await visit(v + 4)); ok(await visit(v + 4, { closed: true, back: true }));
  ok(await visit(v + 3)); await credit(100); ok(await visit(v + 3, { closed: true, back: true }));
  rk = (await prof()).rank; assert.deepEqual([rk.completion.rate, rk.completion.points], [100, 30], "credited, then back: +1 only");
  assert.ok((await k("/api/notifications")).items.some((x) => x.kind === "rank" && x.amount === 5));
  // bonus codes: closed below Gold
  const pc = `PRE${run}`.slice(0, 20), hid = `HID${run}`.slice(0, 20);
  ok(await admin("/api/admin/bonus-codes", { code: pc, points: 40, preview: true }), "preview code");
  ok(await admin("/api/admin/bonus-codes", { code: hid, points: 40 }), "code not shown early");
  let info = await k("/api/bonus");
  assert.deepEqual([info.allowed, info.from, info.codes], [false, "Gold", []]);
  assert.equal((await k("/api/bonus", { code: pc })).status, 403, "Silver can't redeem");
  assert.equal((await low("/api/bonus", { code: pc })).status, 403, "nor a new member");
  assert.equal((await k("/api/rank/claim", {})).status, 403, "no Sunday points");
  for (let i = 0; i < 17; i++) await credit(1);
  assert.equal((await prof()).rank.tier, 1, "74: still Silver");
  await credit(1);
  assert.equal((await prof()).rank.tier, 2, "Gold");
  let p0 = await pts(); const gd = await credit(4000); same(await pts(), p0 + 4600, "Gold +15%");
  p0 = await pts(); await pb("cpx", cpxp(K, gd, 4000, "2")); same(await pts(), p0 - 4600, "a chargeback takes the extra back");
  await credit(1);
  info = await k("/api/bonus"); assert.deepEqual([info.allowed, info.available, info.codes], [true, true, []], "Gold redeems but sees no early codes");
  const list = (await admin("/api/admin/ranks")).members; assert.ok(list.some((m) => m.id === K && m.rank.tier === 2), "listed for the admin");
  ok(await put({ preview_from: 2, sunday: [0, 70, 100] }), "change benefits");
  info = await k("/api/bonus"); assert.ok(info.codes.some((c) => c.code === pc) && !info.codes.some((c) => c.code === hid), "early codes, only the marked ones");
  ok(await k("/api/bonus", { code: pc }), "Gold redeems");
  assert.ok(!(await k("/api/bonus")).codes.some((c) => c.code === pc), "gone once used");
  // offerwalls from a certain rank
  const cw = (await admin("/api/admin/offerwalls")).offerwalls.find((w) => w.slug === "cpx").id, tier = (t) => admin(`/api/admin/offerwalls/${cw}`, { min_tier: t }, "PATCH");
  for (const bad of [4, -1, 1.5, "2", null]) assert.equal((await tier(bad)).status, 400, `min_tier ${bad}`);
  const seen = async (c) => (await c("/api/offerwalls")).offerwalls.find((w) => w.slug === "cpx");
  ok(await tier(2), "from Gold");
  assert.deepEqual([(await seen(low)).locked, (await seen(k)).locked, (await seen(low)).min_tier], [true, false, 2]);
  assert.equal((await low("/api/offerwalls/cpx")).status, 403, "too low"); ok(await k("/api/offerwalls/cpx"), "Gold opens it");
  assert.ok((await low("/api/profile")).walls.some((w) => w.min_tier === 2));
  const LOW = (await low("/api/me")).user.id; await pb("cpx", cpxp(LOW, `lw-${run}`, 5)); assert.equal((await low("/api/me")).points, 5, "finished offers are still paid");
  ok(await tier(3), "from Platinum"); assert.equal((await k("/api/offerwalls/cpx")).status, 403, "Gold too low");
  ok(await tier(0), "everyone"); ok(await low("/api/offerwalls/cpx"), "opens"); assert.equal((await seen(low)).locked, false);
  // free Sunday points
  const isSunday = new Intl.DateTimeFormat("en-US", { timeZone: "America/Los_Angeles", weekday: "short" }).format(new Date()) === "Sun";
  p0 = await pts(); assert.deepEqual((await prof()).claim, { points: 70, open: isSunday, claimed: false });
  const both = await Promise.all([k("/api/rank/claim", {}), k("/api/rank/claim", {})]);
  assert.deepEqual(both.map((x) => x.status).sort(), isSunday ? [200, 409] : [409, 409]);
  same(await pts(), p0 + (isSunday ? 70 : 0), isSunday ? "claimed once" : "only on Sunday");
  if (isSunday) console.log("(Sunday claim tested)");
  ok(await put({ bonus: [0, 0, 0], codes_from: 0 }), "no extra and codes for everyone in the tests below");
}

// ---- cash out ----
for (const m of (await admin("/api/admin/payout-methods")).methods) ok(await admin(`/api/admin/payout-methods/${m.id}`, undefined, "DELETE"), "reset methods");
let w = await a("/api/wallet");
assert.deepEqual([w.minCashout, w.methods.length], [1000, 0]);
assert.equal((await a("/api/wallet/withdraw", { methodId: 1, points: 1000, account: "x" })).status, 400, "no options yet");
assert.equal((await admin("/api/admin/payout-methods", { name: "PayPal", field_label: "PayPal email", min_points: 0 })).status, 400, "min ≥ 1");
const pm = await admin("/api/admin/payout-methods", { name: "PayPal", field_label: "PayPal email", min_points: 1000 });
ok(pm, "add method");
await pb("cpx", cpxp(A, `c2-${run}`, 800));
assert.equal((await a("/api/wallet/withdraw", { methodId: pm.id, points: 1000, account: "a@pp.com" })).status, 409, "800 < 1000");
await pb("cpx", cpxp(A, `c3-${run}`, 1700));
assert.equal((await a("/api/me")).points, 2500);
assert.equal((await a("/api/wallet/withdraw", { methodId: pm.id, points: 999, account: "a@pp.com" })).status, 400, "below minimum");
assert.equal((await a("/api/wallet/withdraw", { methodId: pm.id, points: 3000, account: "a@pp.com" })).status, 409, "more than balance");
assert.equal((await a("/api/wallet/withdraw", { methodId: pm.id, points: 1500, account: "" })).status, 400, "account required");
const w1 = await a("/api/wallet/withdraw", { methodId: pm.id, points: 1500, account: "a@pp.com" });
ok(w1, "request");
assert.equal((await a("/api/me")).points, 1000, "points taken right away");
let adminW = (await admin("/api/admin/withdrawals")).withdrawals.find((x) => x.id === w1.id);
assert.deepEqual([adminW.status, adminW.usd_cents, adminW.account], ["pending", 150, "a@pp.com"]);
ok(await admin(`/api/admin/withdrawals/${w1.id}`, { status: "rejected", note: "wrong email" }, "PATCH"), "reject");
assert.equal((await a("/api/me")).points, 2500, "refunded");
assert.equal((await admin(`/api/admin/withdrawals/${w1.id}`, { status: "paid" }, "PATCH")).status, 409, "handled once");
const w2 = await a("/api/wallet/withdraw", { methodId: pm.id, points: 2000, account: "a@pp.com" });
ok(w2, "request 2");
const statsBefore = (await fetch(`${BASE}/api/public/stats`).then((x) => x.json())).paidCents;
ok(await admin(`/api/admin/withdrawals/${w2.id}`, { status: "paid", note: "txn 123" }, "PATCH"), "paid");
assert.equal((await fetch(`${BASE}/api/public/stats`).then((x) => x.json())).paidCents, statsBefore + 200, "public stats");
w = await a("/api/wallet");
assert.deepEqual([w.balance, w.withdrawals[0].status, w.withdrawals[0].note], [500, "paid", "txn 123"]);
assert.ok(w.history.some((h) => h.kind === "refund") && w.history.some((h) => h.kind === "reversal"));

// ---- security checks ----
ok(await admin(`/api/admin/offerwalls/${cpx.id}`, { allowed_ips: "203.0.113.9" }, "PATCH"), "ip list");
assert.equal((await pb("cpx", cpxp(A, `c4-${run}`, 100))).status, 403, "ip not allowed");
assert.equal((await pb("cpx", cpxp(A, `c5-${run}`, 100), { headers: { "x-forwarded-for": "203.0.113.9" } })).status, 200, "allowed ip");
ok(await admin(`/api/admin/offerwalls/${cpx.id}`, { allowed_ips: "" }, "PATCH"), "ip list cleared");
const warn = await admin(`/api/admin/offerwalls/${cpx.id}`, { hash_algo: "none" }, "PATCH");
assert.ok(warn.warning?.includes("no signature"), "warns about unsigned wall");
ok(await admin(`/api/admin/offerwalls/${cpx.id}`, { hash_algo: "md5" }, "PATCH"), "restore");
// disabled: still listed, can't be opened, not on the homepage
ok(await admin(`/api/admin/offerwalls/${cpx.id}`, { paused: true }, "PATCH"), "pause");
assert.equal((await a("/api/offerwalls")).offerwalls.find((w) => w.slug === "cpx").paused, true);
assert.equal((await a("/api/offerwalls/cpx")).status, 404);
assert.ok(!(await a("/api/public/stats")).partners.some((p) => p.slug === "cpx"));
ok(await admin(`/api/admin/offerwalls/${cpx.id}`, { enabled: true, paused: false }, "PATCH"), "back on"); ok(await a("/api/offerwalls/cpx"), "opens again");
{
  const { id } = await admin("/api/admin/offerwalls", { name: `Soon${run}` });
  ok(await admin(`/api/admin/offerwalls/${id}`, { paused: true }, "PATCH"), "can be shown disabled before it's set up");
  assert.equal((await admin(`/api/admin/offerwalls/${id}`, { enabled: true, paused: false }, "PATCH")).status, 400);
  assert.equal((await a("/api/offerwalls")).offerwalls.find((w) => w.name === `Soon${run}`)?.paused, true, "stays disabled when it can't go on");
  ok(await admin(`/api/admin/offerwalls/${id}`, undefined, "DELETE"), "gone");
}
ok(await admin(`/api/admin/offerwalls/${cpx.id}`, { enabled: false }, "PATCH"), "cpx off");
assert.equal((await pb("cpx", cpxp(A, `c6-${run}`, 100))).status, 403, "switched-off wall refuses");
assert.equal((await a("/api/offerwalls/cpx")).status, 404);
ok(await admin(`/api/admin/offerwalls/${cpx.id}`, { enabled: true }, "PATCH"), "cpx on again");
assert.equal((await admin(`/api/admin/offerwalls/${cpx.id}`, undefined, "DELETE")).status, 409, "can't delete with history");

// ban
ok(await admin(`/api/admin/users/${B}`, { banned: true }, "PATCH"), "ban b");
assert.equal((await b("/api/offerwalls/cpx")).status, 403);
assert.equal((await b("/api/me")).banned, true);

// a new network can be added
const nw = await admin("/api/admin/offerwalls", { name: `Net ${run}` });
ok(nw, "add wall");
assert.equal((await admin("/api/admin/offerwalls", { name: `Net ${run}` })).status, 409, "unique id");
ok(await admin(`/api/admin/offerwalls/${nw.id}`, { app_id: "9", iframe_url: "https://example.com/wall?u={user_id}", secret: "s", hash_param: "sig", hash_algo: "hmac-sha256", hash_template: "{user_id}:{trans_id}:{amount}", enabled: true }, "PATCH"), "configure new wall");
const sig = crypto.createHmac("sha256", "s").update(`${A}:n1:42`).digest("hex");
r = await pb(nw.slug, { user_id: String(A), trans_id: "n1", amount: "42", sig });
assert.deepEqual([r.status, r.text], [200, "OK"], "custom network credit");
assert.equal((await a("/api/me")).points, 642);
ok(await admin(`/api/admin/offerwalls/${nw.id}`, { enabled: false }, "PATCH"), "off");

// logs
const log = (await admin("/api/admin/postbacks")).log;
assert.ok(log.some((l) => !l.ok && l.result.includes("signature")) && log.some((l) => l.ok));
assert.ok((await admin("/api/admin/conversions")).conversions.length >= 5);
const prof = await a("/api/profile");
assert.ok(prof.stats.completed >= 1 && prof.user.created_at, "profile stats");

// --- bonus codes ---
for (const c of (await admin("/api/admin/bonus-codes")).codes)
  if (c.enabled) ok(await admin(`/api/admin/bonus-codes/${c.id}`, { enabled: false }, "PATCH"), "switch off old code");
const bc = client();
ok(await bc("/api/auth/signup", { email: `bc${run}@t.co`, password: "secret1" }), "signup bc");
assert.equal((await admin("/api/admin/bonus-codes", { code: "bad code!", points: 10 })).status, 400, "bad code rejected");
const code = `FLY${run}`.slice(0, 20);
ok(await admin("/api/admin/bonus-codes", { code: code.toLowerCase(), points: 250, max_uses: 1 }), "create bonus code");
assert.equal((await admin("/api/admin/bonus-codes", { code, points: 5 })).status, 409, "duplicate code");
assert.equal((await bc("/api/bonus")).available, true, "NEW tag shows");
const meBefore = await bc("/api/me");
const red = await bc("/api/bonus", { code: ` ${code.toLowerCase()} ` });
ok(red, "redeem"); assert.equal(red.points, 250);
const meAfter = await bc("/api/me");
assert.equal(meAfter.points - meBefore.points, 250, "bonus added to balance");
assert.equal(meAfter.earned, meBefore.earned, "bonus does not count as earned");
assert.equal((await bc("/api/bonus", { code })).status, 409, "same user can't redeem twice");
const bc2 = client(); ok(await bc2("/api/auth/signup", { email: `bc2${run}@t.co`, password: "secret1" }), "signup bc2");
assert.equal((await bc2("/api/bonus", { code })).status, 410, "max uses reached");
assert.equal((await bc("/api/bonus")).available, false, "NEW tag gone");
assert.equal((await admin("/api/bonus", { code })).status, 403, "admin can't redeem");
const g = client(); ok(await g("/api/auth/signup", { email: `g${run}@t.co`, password: "secret1" }), "signup g");
for (let i = 0; i < 10; i++) assert.equal((await g("/api/bonus", { code: `NOPE${i}X` })).status, 404, "wrong code");
assert.equal((await g("/api/bonus", { code })).status, 429, "guessing is rate limited");
const row = (await admin("/api/admin/bonus-codes")).codes.find((c) => c.code === code);
assert.equal(row.uses, 1); assert.equal(row.points_given, 250);
assert.equal((await admin(`/api/admin/bonus-codes/${row.id}`, undefined, "DELETE")).status, 409, "used code can't be deleted");

// --- a wall that checks signatures can't go live without its secret ---
ok(await admin(`/api/admin/offerwalls/${cpx.id}`, { enabled: false }, "PATCH"), "cpx off");
const r1 = await pb("cpx", cpxp(A, `retry-${run}`, 70));
assert.ok(r1.status >= 400, "refused while off");
assert.equal((await admin(`/api/admin/offerwalls/${cpx.id}`, { secret: "", enabled: true }, "PATCH")).status, 400, "no secret → can't go live");
assert.equal((await admin("/api/admin/offerwalls")).offerwalls.find((w) => w.id === cpx.id).enabled, false, "stays off");
ok(await admin(`/api/admin/offerwalls/${cpx.id}`, { secret: "cpx_secret", enabled: true }, "PATCH"), "secret back, live");
// --- retry a refused postback after fixing the setting ---
const before = (await a("/api/me")).points;
const refused = (await admin("/api/admin/postbacks")).log.find((l) => !l.ok && l.query.includes(`retry-${run}`));
assert.ok(refused, "refused postback logged");
ok(await admin(`/api/admin/postbacks/${refused.id}/retry`, {}), "retry accepted");
assert.equal((await a("/api/me")).points - before, 70, "retry credits once");
assert.equal((await admin(`/api/admin/postbacks/${refused.id}/retry`, {})).status, 409, "already retried does nothing more");
assert.equal((await a("/api/me")).points - before, 70, "still credited once");
assert.equal((await a(`/api/admin/postbacks/${refused.id}/retry`, {})).status, 403, "users can't retry");

// --- admin sets any cash-out minimum ---
const cheap = await admin("/api/admin/payout-methods", { name: "Gift card", field_label: "Email", min_points: 300 });
ok(cheap, "min 300 allowed");
assert.equal((await client()("/api/public/stats")).minCashout, 300, "lowest minimum shown publicly");
{
  const { partners } = await client()("/api/public/stats");
  assert.ok(partners.some((p) => p.slug === "cpx") && !/secret|app_id|iframe/.test(JSON.stringify(partners)), "partners are public, their settings aren't");
}
const cu = client(); ok(await cu("/api/auth/signup", { email: `cu${run}@t.co`, password: "secret1" }), "signup cu");
const CU = (await cu("/api/me")).user.id;
ok(await admin(`/api/admin/users/${CU}`, { adjust: 400, reason: "test" }, "PATCH"), "give 400");
assert.equal((await cu("/api/wallet/withdraw", { methodId: cheap.id, points: 299, account: "x@y.z" })).status, 400, "below 300");
ok(await cu("/api/wallet/withdraw", { methodId: cheap.id, points: 300, account: "x@y.z" }), "cash out 300 with 400 balance");
assert.equal((await cu("/api/wallet")).minCashout, 300);
ok(await admin(`/api/admin/payout-methods/${cheap.id}`, { min_points: 5 }, "PATCH"), "change min to 5");
assert.equal((await admin(`/api/admin/payout-methods/${cheap.id}`, { min_points: 0 }, "PATCH")).status, 400, "0 rejected");

// --- chat roles: OWNER, MOD, delete permission ---
const mo = client(), us = client();
ok(await mo("/api/auth/signup", { email: `mo${run}@t.co`, password: "secret1", name: `Mod${run}` }), "signup mod");
ok(await us("/api/auth/signup", { email: `us${run}@t.co`, password: "secret1", name: `User${run}` }), "signup user");
const MO = (await mo("/api/me")).user.id, US = (await us("/api/me")).user.id;
for (let i = 0; i < 5; i++) await pb("cpx", cpxp(US, `us${i}-${run}`, 120)); // Silver, so chat is open 
assert.equal((await us("/api/chat/moderate", { userId: MO, action: "mute" })).status, 403, "users can't moderate");
assert.equal((await mo("/api/chat/moderate", { userId: US, action: "mute" })).status, 403, "not a mod yet");
ok(await admin("/api/chat/moderate", { userId: MO, action: "mod" }), "owner makes MOD");
const modView = await mo("/api/chat");
assert.equal(modView.myRole, "mod"); assert.equal(modView.unlocked, true, "mods can use chat");
assert.equal((await mo("/api/chat/moderate", { userId: US, action: "mod" })).status, 403, "MOD can't make MODs");
const ownerId = (await admin("/api/me")).user.id;
assert.equal((await mo("/api/chat/moderate", { userId: ownerId, action: "mute" })).status, 403, "MOD can't mute owner");
ok(await us("/api/chat", { body: "hello from user" }), "user posts");
ok(await mo("/api/chat/moderate", { userId: US, action: "mute" }), "MOD mutes user");
assert.equal((await us("/api/chat", { body: "can I?" })).status, 403, "muted");
assert.equal((await mo("/api/chat")).messages.find((m) => m.user_id === US).muted, true, "staff see muted");
assert.equal((await us("/api/chat")).messages.find((m) => m.user_id === US).muted, undefined, "users don't");
ok(await mo("/api/chat/moderate", { userId: US, action: "unmute" }), "MOD unmutes");
ok(await mo("/api/chat", { body: "mod here" }), "mod posts");
const roles = (await us("/api/chat")).messages;
assert.equal(roles.find((m) => m.user_id === MO).chatRole, "mod");
assert.equal(roles.find((m) => m.body === "Welcome!")?.chatRole ?? "owner", "owner");
const myMsg2 = roles.find((m) => m.user_id === US && m.body === "hello from user");
assert.equal((await us(`/api/chat/${myMsg2.id}`, undefined, "DELETE")).status, 403, "can't delete own until allowed");
const modMsg = roles.find((m) => m.user_id === MO);
assert.equal((await us(`/api/chat/${modMsg.id}`, undefined, "DELETE")).status, 403, "never others' messages");
assert.equal((await mo(`/api/chat/${myMsg2.id}`, undefined, "DELETE")).status, 403, "MODs don't delete");
ok(await admin(`/api/admin/users/${US}`, { chat_can_delete: true }, "PATCH"), "admin allows delete");
ok(await us(`/api/chat/${myMsg2.id}`, undefined, "DELETE"), "now can delete own");
ok(await admin(`/api/chat/${modMsg.id}`, undefined, "DELETE"), "owner deletes any");
ok(await admin("/api/chat/moderate", { userId: MO, action: "unmod" }), "owner removes MOD");
assert.equal((await mo("/api/chat/moderate", { userId: US, action: "mute" })).status, 403, "ex-mod can't mute");

// --- FlyDollar Credits + game ---
{
  const gp = client(); ok(await gp("/api/auth/signup", { email: `gp${run}@t.co`, password: "secret1" }), "signup gamer");
  assert.equal((await gp("/api/game")).status, 404, "game doesn't exist for users without credits");
  const page = await fetch(`${BASE}/game`, { headers: { cookie: "" } });
  // every page's address ends in .cgi, the plain one leads there, postbacks keep their address
  for (const [from, to] of [["/", "/index.cgi"], ["/terms", "/terms.cgi"], ["/signup?to=offers", "/signup.cgi?to=offers"], ["/earn/cpx", "/earn/cpx.cgi"]]) {
    const r = await fetch(BASE + from, { redirect: "manual" });
    assert.equal(r.status, 307, `${from} redirects`);
    assert.equal(new URL(r.headers.get("location"), BASE).href, BASE + to, `${from} leads to ${to}`);
    assert.equal((await fetch(BASE + to, { redirect: "manual" })).status, 200, `${to} opens`);
  }
  assert.equal((await fetch(BASE + "/nothing.cgi")).status, 404, "an unknown .cgi page is a 404");
  assert.match((await fetch(BASE + "/authenticity.cgi")).headers.get("content-security-policy"), /frame-ancestors 'self'/, "can't be framed by other sites");
  // copying programs get an error, everyone else and every postback goes through
  for (const ua of ["Wget/1.21", "Mozilla/4.5 (compatible; HTTrack 3.0x; Windows 98)", "curl/8.5.0", "SiteSucker/5.1"]) {
    const r = await fetch(BASE + "/index.cgi", { headers: { "user-agent": ua } });
    assert.equal(r.status, 403, ua); assert.ok(!(await r.text()).includes("_next"), "names none of our files");
    assert.notEqual((await fetch(BASE + "/api/postback/cpx", { headers: { "user-agent": ua } })).headers.get("content-type"), "text/html; charset=utf-8", "postbacks are not stopped");
  }
  for (const ua of ["facebookexternalhit/1.1", "WhatsApp/2.23", "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15", "GuzzleHttp/7", ""])
    assert.equal((await fetch(BASE + "/index.cgi", { headers: { "user-agent": ua } })).status, 200, ua || "no name");
  // certificate number: only the admin changes it, members see it while it's switched on
  const cert = (b) => admin("/api/admin/certificate", b, "PUT"), shown = async () => (await client()("/api/public/stats")).certificate;
  assert.equal((await client()("/api/admin/certificate", { cfn: "1", shown: true }, "PUT")).status, 401, "admin only");
  ok(await cert({ cfn: " CFN# AB-123 ", issued: "2026-02-01", shown: true }), "saved"); assert.deepEqual(await shown(), { cfn: "AB-123", issued: "2026-02-01" });
  for (const bad of [{ cfn: "<b>" }, { cfn: "1".repeat(41) }, { cfn: "1", issued: "2026-02-31" }]) assert.equal((await cert({ shown: true, ...bad })).status, 400, JSON.stringify(bad));
  ok(await cert({ cfn: "AB-123", shown: false }), "hidden"); assert.equal(await shown(), null);
  ok(await cert({ cfn: "", shown: true }), "emptied"); assert.equal(await shown(), null, "no number, no tag");
  assert.equal(page.status, 404, "/game page is a 404 when signed out");
  assert.equal((await gp("/game")).status, 404, "/game page is a 404 without credits");
  let g;
  assert.equal((await gp("/api/me")).gameOpen, false, "no game button yet");
  assert.equal((await gp("/api/game", { action: "start" })).status, 404, "can't start without credits");
  assert.equal((await admin("/api/admin/bonus-codes", { code: `CR${run}`.slice(0, 20), points: 5000, reward: "credits" })).status, 400, "credits capped");
  const crCode = `CR${run}`.slice(0, 20);
  ok(await admin("/api/admin/bonus-codes", { code: crCode, points: 2, reward: "credits" }), "credits code");
  const p0 = (await gp("/api/me")).points;
  const red2 = await gp("/api/bonus", { code: crCode }); ok(red2, "redeem credits");
  assert.equal(red2.reward, "credits"); assert.equal(red2.credits, 2);
  let me = await gp("/api/me"); assert.equal(me.credits, 2); assert.equal(me.points, p0, "credits don't add points"); assert.equal(me.gameOpen, true);
  assert.equal((await gp("/game")).status, 200, "/game page opens once credits are redeemed");
  assert.equal((await admin("/api/admin/game", { win_pct: 150, prizes: [] }, "PUT")).status, 400, "bad settings");
  const prizes = [{ symbol: "fly", points: 0, weight: 0 }, { symbol: "gem", points: 0, weight: 0 }, { symbol: "gold", points: 250, weight: 1 }, { symbol: "cash", points: 0, weight: 0 }];
  ok(await admin("/api/admin/game", { win_pct: 100, prizes }, "PUT"), "always win");
  assert.equal((await gp("/api/game", { action: "pick", tile: 1 })).status, 404, "start first");
  g = await gp("/api/game", { action: "start" }); ok(g, "start");
  assert.equal(g.credits, 1, "1 credit spent"); assert.equal(g.play.status, "active");
  assert.ok(!JSON.stringify(g).includes("sequence"), "result not sent to the browser");
  assert.equal((await gp("/api/game", { action: "start" })).status, 409, "one game at a time");
  ok(await gp("/api/game", { action: "pick", tile: 4 }), "pick 1");
  assert.equal((await gp("/api/game", { action: "pick", tile: 4 })).status, 409, "same square twice");
  assert.equal((await gp("/api/game", { action: "pick", tile: 27 })).status, 400, "off the grid");
  ok(await gp("/api/game", { action: "pick", tile: 13 }), "pick 2");
  g = await gp("/api/game", { action: "pick", tile: 26 }); ok(g, "pick 3");
  assert.equal(g.play.status, "won"); assert.equal(g.play.prize, 250);
  assert.ok(g.play.picks.every((x) => x.symbol === "gold"), "three golds");
  me = await gp("/api/me"); assert.equal(me.points, p0 + 250, "prize paid");
  assert.equal(me.gameOpen, true, "still open while credits are left"); assert.equal(me.credits, 1);
  ok(await admin("/api/admin/game", { win_pct: 0, prizes }, "PUT"), "never win");
  ok(await gp("/api/game", { action: "start" }), "start 2");
  for (const t of [0, 1, 2]) g = await gp("/api/game", { action: "pick", tile: t });
  assert.equal(g.play.status, "lost");
  const sy = g.play.picks.map((x) => x.symbol); assert.ok(!(sy[0] === sy[1] && sy[1] === sy[2]), "no three of a kind on a loss");
  me = await gp("/api/me"); assert.equal(me.credits, 0); assert.equal(me.points, p0 + 250, "no prize on a loss");
  assert.equal(me.gameOpen, false, "hidden once credits are used up");
  assert.equal((await gp("/api/game", { action: "start" })).status, 404, "no credits, no game");
  assert.equal((await gp("/api/game")).status, 404, "hidden again once credits are used up");
  assert.equal((await gp("/game")).status, 404, "/game page is a 404 again");
  assert.equal((await admin("/api/game", { action: "start" })).status, 403, "admins don't play");
  assert.equal((await admin("/api/game")).status, 404, "admins don't see it");
  const gs = await admin("/api/admin/game"); assert.ok(gs.stats.plays >= 2 && gs.stats.wins >= 1);
  ok(await admin("/api/admin/game", { win_pct: 20, prizes: [{ symbol: "fly", points: 1000, weight: 1 }, { symbol: "gem", points: 500, weight: 2 }, { symbol: "gold", points: 250, weight: 5 }, { symbol: "cash", points: 100, weight: 12 }] }, "PUT"), "restore defaults");
}

// --- FlyDollar Credits as a cash-out option (points → personal code → credits) ---
{
  const fc = await admin("/api/admin/payout-methods", { name: "FlyDollar Credits", kind: "credits", points_per_credit: 200, min_points: 1 });
  ok(fc, "credits option");
  const opt = (await admin("/api/admin/payout-methods")).methods.find((m) => m.id === fc.id);
  assert.equal(opt.kind, "credits"); assert.equal(opt.points_per_credit, 200); assert.equal(opt.logo, "flycredits");
  const cx = client(), other = client();
  ok(await cx("/api/auth/signup", { email: `cx${run}@t.co`, password: "secret1" }), "signup cx");
  ok(await other("/api/auth/signup", { email: `ot${run}@t.co`, password: "secret1" }), "signup other");
  const CX = (await cx("/api/me")).user.id;
  ok(await admin(`/api/admin/users/${CX}`, { adjust: 700, reason: "test" }, "PATCH"), "give 700");
  assert.equal((await cx("/api/wallet/withdraw", { methodId: fc.id, points: 150 })).status, 400, "less than 1 credit");
  const wd = await cx("/api/wallet/withdraw", { methodId: fc.id, points: 650 }); ok(wd, "swap points for credits");
  assert.equal(wd.credits, 3); assert.equal(wd.points, 600, "charged whole credits only");
  assert.equal((await cx("/api/me")).points, 100);
  assert.equal((await cx("/api/me")).credits, 0, "credits come after approval");
  const ap = await admin(`/api/admin/withdrawals/${wd.id}`, { status: "paid" }, "PATCH"); ok(ap, "approve");
  assert.match(ap.code, /^FLYC[A-Z0-9]{10}$/);
  const mine = (await cx("/api/wallet")).withdrawals.find((x) => x.id === wd.id);
  assert.equal(mine.code, ap.code); assert.equal(mine.credits, 3); assert.equal(mine.code_used, false); assert.equal(mine.usd_cents, 0);
  assert.equal((await other("/api/bonus", { code: ap.code })).status, 404, "personal code: nobody else can use it");
  const rr = await cx("/api/bonus", { code: ap.code }); ok(rr, "redeem own code"); assert.equal(rr.credits, 3);
  const me2 = await cx("/api/me"); assert.equal(me2.credits, 3); assert.equal(me2.gameOpen, true, "game unlocked");
  assert.equal((await cx("/api/wallet")).withdrawals.find((x) => x.id === wd.id).code_used, true);
  assert.equal((await cx("/api/bonus", { code: ap.code })).status, 409, "once");
  // amounts below the price of one credit are refused
  const wd2 = await cx("/api/wallet/withdraw", { methodId: fc.id, points: 100 });
  assert.equal(wd2.status, 400, "100 < 200 per credit");
  ok(await admin(`/api/admin/payout-methods/${fc.id}`, { enabled: false }, "PATCH"), "credits option off");
}

// --- the FlyDollar emoji unlocks at 1,000 earned ---
{
  const f = client();
  ok(await f("/api/auth/signup", { email: `fly${run}@t.co`, password: "secret1" }), "signup fly");
  const F = (await f("/api/me")).user.id;
  for (const [i, n] of [995, 1, 1, 1, 1].entries()) await pb("cpx", cpxp(F, `f1${i}-${run}`, n));
  assert.equal((await f("/api/chat")).canFly, false, "locked at 999");
  assert.equal((await f("/api/chat", { body: "typed by hand :fly:" })).status, 403, "can't be typed either");
  await pb("cpx", cpxp(F, `f2-${run}`, 1));
  assert.equal((await f("/api/chat")).canFly, true, "unlocked at 1,000");
  ok(await f("/api/chat", { body: "hi :fly:" }), "can use it");
  ok(await admin("/api/chat", { body: ":fly:" }), "the owner always can");
}

// --- support, notifications and the activity log ---
{
  const m1 = client(), m2 = client();
  ok(await m1("/api/auth/signup", { email: `s1${run}@t.co`, password: "secret1", name: `Sue${run}` }), "signup s1");
  ok(await m2("/api/auth/signup", { email: `s2${run}@t.co`, password: "secret1" }), "signup s2 (no name)");
  const M1 = (await m1("/api/me")).user.id, M2 = (await m2("/api/me")).user.id;

  // support: private, both ways, staff side admin only
  assert.equal((await client()("/api/support")).status, 401, "support needs sign-in");
  assert.equal((await m1("/api/support", { body: "  " })).status, 400, "empty");
  assert.equal((await m1("/api/support", { body: "x".repeat(1001) })).status, 400, "too long");
  ok(await m1("/api/support", { body: "My points are missing" }), "member writes");
  assert.equal((await m1("/api/support", { body: "again" })).status, 429, "rate limit");
  assert.deepEqual((await m2("/api/support")).messages, [], "others don't see it");
  for (const c of [m2, client()]) assert.ok([401, 403].includes((await c("/api/admin/support")).status), "inbox is admin only");
  assert.equal((await m2(`/api/admin/support/${M1}`)).status, 403);
  assert.equal((await m2(`/api/admin/support/${M1}`, { body: "fake staff" })).status, 403);
  assert.equal((await admin("/api/admin/support")).threads.find((t) => t.user_id === M1).waiting, true, "waiting for an answer");
  ok(await admin(`/api/admin/support/${M1}`, { body: "Which offer was it?" }), "admin replies");
  assert.equal((await admin("/api/admin/support")).threads.find((t) => t.user_id === M1).waiting, false, "answered");
  assert.equal((await admin("/api/admin/support/99999999", { body: "hi" })).status, 404, "no such user");
  assert.deepEqual((await m1("/api/support")).messages.map((m) => m.from_staff), [false, true]);

  // "is typing": each side sees the other one only
  const adm = `/api/admin/support/${M1}`;
  ok(await m1("/api/support/typing", {}), "member types");
  assert.equal((await admin(adm)).typing, true); assert.equal((await m1("/api/support")).typing, false);
  ok(await admin(`${adm}/typing`, {}), "admin types");
  assert.equal((await m1("/api/support")).typing, true); assert.equal((await m2("/api/support")).typing, false);
  assert.equal((await m2(`${adm}/typing`, {})).status, 403);
  // files: checked by content, private to the member and the team
  const PNG = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==", "base64");
  const form = (data, name, text = "") => { const f = new FormData(); f.append("body", text); f.append("file", new Blob([data], { type: "image/png" }), name); return f; };
  assert.equal((await m1.form("/api/support", form("<script>alert(1)</script>", "x.png"))).status, 400, "not really a picture");
  assert.ok([400, 413].includes((await m1.form("/api/support", form(Buffer.concat([PNG, Buffer.alloc(4.2 * 1024 * 1024)]), "big.png"))).status), "too big");
  await new Promise((r) => setTimeout(r, 3100));
  ok(await m1.form("/api/support", form(PNG, "my shot.png")), "sends a picture without text");
  assert.equal((await admin(adm)).typing, false, "stops when sent");
  const sent = (await admin(adm)).messages.at(-1);
  assert.deepEqual([sent.body, sent.file.name, sent.file.mime, sent.file.size], ["", "my shot.png", "image/png", PNG.length]);
  const url = `/api/support/files/${sent.file.id}`;
  for (const c of [m1, admin]) { const g = await c.raw(url); assert.equal(g.status, 200); assert.equal(g.headers.get("x-content-type-options"), "nosniff"); assert.ok(Buffer.from(await g.arrayBuffer()).equals(PNG)); }
  assert.equal((await m2.raw(url)).status, 404, "others can't open it"); assert.equal((await client().raw(url)).status, 401);
  ok(await admin.form(adm, form("%PDF-1.4 test", "Answer.pdf", "See this")), "admin sends a PDF");
  const pdf = (await m1("/api/support")).messages.at(-1);
  assert.match((await m1.raw(`/api/support/files/${pdf.file.id}`)).headers.get("content-disposition"), /^attachment/);

  // notifications: the reply, points, chargebacks; seen once opened; own to each member
  assert.equal((await client()("/api/notifications")).status, 401);
  await pb("cpx", cpxp(M1, `n1-${run}`, 90));
  await pb("cpx", cpxp(M1, `n2-${run}`, 40));
  await pb("cpx", cpxp(M1, `n2-${run}`, 40, "2"));
  let nt = await m1("/api/notifications");
  assert.deepEqual([nt.unread, nt.items.map((i) => i.kind).sort()], [5, ["offer", "offer", "reversal", "support", "support"]]);
  ok(await m1("/api/notifications", {}), "mark seen");
  assert.equal((await m1("/api/notifications")).unread, 0, "seen");
  assert.equal((await m2("/api/notifications")).items.length, 0, "not shared");

  // log: earnings are shared, chargebacks only with their owner and the admin
  const of = (r, name) => r.logs.filter((l) => l.name === name).map((l) => l.type).sort();
  const name = `Sue${run}`;
  for (const q of ["", "?show=mine", "?show=chargeback"]) {
    const open = (await client()(`/api/logs${q}`)).logs;
    assert.ok(open.every((l) => l.name === "A member" && !l.me && !l.pending && l.type !== "chargeback"), "visitors get no names and nothing private");
  }
  assert.deepEqual(of(await m1("/api/logs"), name), ["chargeback", "earned", "earned"], "own chargeback visible");
  assert.deepEqual(of(await m2("/api/logs"), name), ["earned", "earned"], "others don't see it");
  assert.deepEqual((await m2("/api/logs?show=chargeback")).logs, [], "nor with the filter");
  assert.ok(of(await admin("/api/logs?show=chargeback"), name).length === 1, "admin sees it");
  assert.ok((await m1("/api/logs?show=mine")).logs.every((l) => l.me), "only mine");
  await pb("cpx", cpxp(M2, `n3-${run}`, 1200));
  const nameless = (await m1("/api/logs")).logs.find((l) => l.points === 1200);
  assert.equal(nameless.name, `Member ${M2}`, "email never shown");
  assert.ok(!JSON.stringify(await m1("/api/logs")).includes("@t.co"));
  // cash-outs: only the owner sees a pending one, everyone sees it once paid
  const pay = await admin("/api/admin/payout-methods", { name: `Pay${run}`, field_label: "Email", min_points: 1000 });
  const wd = await m2("/api/wallet/withdraw", { methodId: pay.id, points: 1000, account: "secret@acc.co" }); ok(wd, "cash out");
  const cash = async (c) => (await c("/api/logs?show=cashout")).logs.find((l) => l.what === `Pay${run}`);
  assert.equal(await cash(m1), undefined, "pending is private");
  assert.equal((await cash(m2)).pending, true);
  ok(await admin(`/api/admin/withdrawals/${wd.id}`, { status: "paid" }, "PATCH"), "paid");
  assert.deepEqual([(await cash(m1)).pending, (await cash(m1)).cents], [false, 100]);
  assert.ok(!JSON.stringify(await m1("/api/logs")).includes("secret@acc.co"), "payment details never shown");
  assert.ok((await m2("/api/notifications")).items.some((i) => i.kind === "paid"), "paid notification");
  // a banned member can still reach support, and leaves the shared log
  ok(await admin(`/api/admin/users/${M2}`, { banned: true }, "PATCH"), "ban");
  ok(await m2("/api/support", { body: "Why am I banned?" }), "banned can write to support");
  assert.equal(await cash(m1), undefined, "banned members are hidden");
}

// --- automatic checks: needs the server started with PROXYCHECK_URL=http://127.0.0.1:3999 ---
if (process.env.VPN_MOCK) {
  const { createServer } = await import("node:http");
  const seen = [];
  const mock = createServer((req, res) => {
    const ip = decodeURIComponent(req.url.slice(1).split("?")[0]);
    seen.push(req.url);
    const n = Number(ip.split(".")[0]);
    const type = { 81: "Wireless", 82: "Business" }[n] ?? "Residential";
    const vpn = n === 85;
    if (n === 86) return res.writeHead(429).end(JSON.stringify({ status: "denied", message: "quota used up" }));
    const ok = { network: { asn: n === 84 ? "AS36183" : "AS100", type }, device_estimate: { address: n === 83 ? 500 : 3 }, detections: { vpn: vpn || n === 84, proxy: false, tor: false, anonymous: vpn || n === 84 } };
    res.end(JSON.stringify({ status: "ok", [ip.includes(":") ? "2a01:0:0:1::9" : ip]: ok }));
  }).listen(3999);
  const r = () => Math.floor(Math.random() * 254) + 1;
  const tail = `${r()}.${r()}.${r()}`;
  const join = async (ip, tag) => {
    const c = client({ "x-forwarded-for": ip });
    const email = `g${tag}${run}@t.co`;
    ok(await c("/api/auth/signup", { email, password: "secret1", name: tag }), `join ${tag}`);
    const me = await c("/api/me");
    const row = (await admin("/api/admin/users")).users.find((u) => u.email === email);
    return { c, email, me, row, id: me.user.id };
  };
  const state = (x) => [x.me.banned, x.row.flag];

  assert.deepEqual(state(await join(`85.${tail}`, "vpn")), [true, "vpn"], "vpn is suspended");
  const h1 = await join(`90.${tail}`, "h1"), h2 = await join(`90.${tail}`, "h2");
  assert.deepEqual([state(h1), state(h2)], [[false, ""], [true, "household"]], "second account at home is suspended, first is not");
  assert.match(h2.row.flag_note, new RegExp(`#${h1.id}$`));
  for (const n of [81, 82, 83, 84, 86]) {
    assert.deepEqual(state(await join(`${n}.${tail}`, `a${n}`)), [false, ""], `${n}: first account fine`);
    assert.deepEqual(state(await join(`${n}.${tail}`, `b${n}`)), [false, "household"], `${n}: shared connection only flagged`);
  }
  assert.equal((await admin("/api/admin/guard")).last_status, "quota used up", "problems are shown to the admin");
  const net = `2a01:${r().toString(16)}:${r().toString(16)}:${r().toString(16)}`;
  const v1 = await join(`${net}::1`, "v1"), v2 = await join(`${net}:9:8:7:6`, "v2");
  assert.deepEqual([state(v1), state(v2)], [[false, ""], [true, "household"]], "same IPv6 home");

  // login counts too: an account made elsewhere is caught when it logs in at the same home
  const away = await join(`91.${tail}`, "away");
  const at = client({ "x-forwarded-for": `90.${tail}` });
  ok(await at("/api/auth/login", { email: away.email, password: "secret1" }), "suspended members can still log in");
  assert.equal((await at("/api/me")).flag, "household");
  assert.equal((await at("/api/offerwalls/cpx")).status, 403, "no offers while suspended");
  ok(await at("/api/support", { body: "It's my sister's account" }), "and write to support");
  // the admin reopens it: the next login leaves it alone
  ok(await admin(`/api/admin/users/${away.id}`, { banned: false }, "PATCH"), "reopen");
  ok(await at("/api/auth/login", { email: away.email, password: "secret1" }), "login again");
  assert.equal((await at("/api/me")).banned, false, "stays open");

  // the key is used but never shown
  ok(await admin("/api/admin/guard", { key: "test-key" }, "PUT"), "key");
  assert.equal((await a("/api/admin/guard")).status, 403);
  await join(`92.${tail}`, "k");
  assert.ok(seen.at(-1).includes("key=test-key"));
  const g = await admin("/api/admin/guard");
  assert.deepEqual([g.has_key, g.last_status, JSON.stringify(g).includes("test-key")], [true, "ok", false]);
  ok(await admin("/api/admin/guard", { key: "" }, "PUT"), "key removed");
  mock.close();
}

// --- deleting a member ---
{
  const d = client();
  const email = `del${run}@t.co`;
  ok(await d("/api/auth/signup", { email, password: "secret1", name: "Dee" }), "join");
  const id = (await d("/api/me")).user.id;
  ok(await d("/api/support", { body: "please delete me" }), "support");
  ok(await admin(`/api/admin/users/${id}`, { adjust: 3000, reason: "x" }, "PATCH"), "points");
  const pay = await admin("/api/admin/payout-methods", { name: `Del${run}`, field_label: "Email", min_points: 1000 });
  const w = await d("/api/wallet/withdraw", { methodId: pay.id, points: 1000, account: "dee@pay.co" }); ok(w, "cash out");
  const del = (e) => admin(`/api/admin/users/${id}`, { email: e }, "DELETE");
  assert.equal((await d(`/api/admin/users/${id}`, { email }, "DELETE")).status, 403, "members can't delete");
  assert.equal((await del("other@t.co")).status, 400, "email must match");
  assert.equal((await del(email)).status, 409, "not while a cash-out waits");
  ok(await admin(`/api/admin/withdrawals/${w.id}`, { status: "paid" }, "PATCH"), "pay");
  ok(await del(email), "delete");
  assert.equal((await d("/api/me")).status, 401, "signed out everywhere");
  assert.equal((await d("/api/auth/login", { email, password: "secret1" })).status, 401);
  const all = JSON.stringify([await admin("/api/admin/users"), await admin("/api/admin/withdrawals"), await admin("/api/admin/support"), await admin("/api/logs")]);
  assert.ok(!all.includes(email) && !all.includes("dee@pay.co") && !all.includes('"Dee"'), "no personal data left");
  assert.ok((await admin("/api/admin/withdrawals")).withdrawals.some((x) => x.id === w.id), "payment record stays");
  ok(await client()("/api/auth/signup", { email, password: "secret1" }), "the email is free again");
}

// ---- instant gift cards ----
{
  const GB = { "x-vercel-ip-country": "GB" }, g = client(GB), h = client(GB), P = "/api/admin/payout-methods";
  for (const [c, n] of [[g, "g"], [h, "h"]]) ok(await c("/api/auth/signup", { email: `gift${n}${run}@t.co`, password: "secret1" }), "join");
  const [gid, hid] = [(await g("/api/me")).user.id, (await h("/api/me")).user.id];
  const give = (id, n) => admin(`/api/admin/users/${id}`, { adjust: n, reason: "x" }, "PATCH");
  ok(await give(gid, 3000), "points");
  for (const bad of [{ currency: "XXX" }, { countries: ["zz"] }, { countries: "gb" }, { points_per_credit: 0 }])
    assert.equal((await admin(P, { name: "x", kind: "giftcard", ...bad })).status, 400, JSON.stringify(bad));
  const { id } = await admin(P, { name: `Amazon GBP`, kind: "giftcard", currency: "GBP", points_per_credit: 1250, countries: ["gb"] });
  const C = `${P}/${id}/codes`, opt = async (c) => (await c("/api/wallet")).methods.find((m) => m.id === id);
  const buy = (c, amount, points) => c("/api/wallet/withdraw", { methodId: id, amount, points });
  const code = (n) => `AMZ${run}-${n}`;
  assert.deepEqual((await opt(g)).amounts, [], "out of stock");
  assert.ok(!(await g("/api/public/stats")).payoutMethods.some((m) => m.id === id), "not advertised without codes");
  assert.equal((await g(C)).status, 403); assert.equal((await g(C, { amount: 1, codes: "x" })).status, 403);
  for (const bad of [{ amount: 0, codes: "a" }, { amount: "x", codes: "a" }, { amount: 5, codes: " \n " }]) assert.equal((await admin(C, bad)).status, 400);
  assert.deepEqual((({ added, skipped }) => [added, skipped])(await admin(C, { amount: 2, codes: `${code(1)}\n${code(2)}\n\n${code(1)}` })), [2, 0]);
  assert.deepEqual((({ added, skipped }) => [added, skipped])(await admin(C, { amount: 10, codes: `${code(1).toLowerCase()}\n${code(3)}` })), [1, 1], "a code can't be loaded twice");
  const m = await opt(g);
  assert.deepEqual([m.amounts, m.countries], [[{ cents: 200, points: 2500 }, { cents: 1000, points: 12500 }], ["gb"]]);
  // other countries don't see it and can't redeem it; the account's country counts, not today's connection
  const us = { "x-vercel-ip-country": "US" }, o = client(us);
  ok(await o("/api/auth/signup", { email: `gifto${run}@t.co`, password: "secret1" }), "join");
  const oid = (await o("/api/me")).user.id; ok(await give(oid, 20000), "points");
  for (const c of [o, client(us), client()]) assert.ok(!(await c("/api/public/stats")).payoutMethods.some((x) => x.id === id), "hidden elsewhere");
  assert.ok((await client(GB)("/api/public/stats")).payoutMethods.some((x) => x.id === id), "shown to visitors there");
  assert.equal(await opt(o), undefined);
  assert.equal((await buy(o, 200, 2500)).status, 403);
  assert.equal((await o("/api/me")).points, 20000);
  ok(await admin(`/api/admin/users/${oid}`, { country: "gb" }, "PATCH"), "admin corrects the country");
  assert.equal((await opt(o)).id, id);
  ok(await admin(`${P}/${id}`, { countries: [] }, "PATCH"), "everywhere");
  assert.ok((await client()("/api/public/stats")).payoutMethods.some((x) => x.id === id), "no countries = everybody");
  ok(await admin(`${P}/${id}`, { countries: ["gb"] }, "PATCH"), "limit again");
  assert.ok(!JSON.stringify(await g("/api/wallet")).includes(code(1)), "codes aren't sent before redeeming");
  assert.equal((await g("/api/public/stats")).payoutMethods.find((x) => x.id === id).from, 2500);

  const no = async (r, re) => { ok(r, "answer"); assert.match(r.declined, re); assert.equal(r.code, undefined); };
  await no(await buy(g, 1000, 12500), /costs 12,500/);
  await no(await buy(g, 1000, 1), /price/); // can't choose your own price
  await no(await buy(g, 700, 100), /sold out/);
  assert.equal((await g("/api/me")).points, 3000, "declined takes nothing");
  const got = await buy(g, 200, 2500);
  assert.deepEqual([got.code, got.face], [code(1), "£2.00"], "oldest code first");
  const gw = await g("/api/wallet");
  assert.deepEqual([gw.balance, gw.giftCards.length, gw.giftCards[0].code, gw.giftCards[0].amount_cents], [500, 1, code(1), 200]);
  assert.ok(!gw.withdrawals.some((x) => x.id === got.id) && !(await h("/api/wallet")).giftCards.length, "shown once, only to its owner");
  assert.equal((await g("/api/notifications")).items.filter((x) => x.id === `w${got.id}`).length, 0);

  // one code left, several taps and two members at once: exactly one gets it
  ok(await give(gid, 20000), "points"); ok(await give(hid, 20000), "points");
  const race = await Promise.all([g, h, g, h, g, h].map((c) => buy(c, 200, 2500)));
  assert.deepEqual([race.filter((x) => x.code).length, race.find((x) => x.code).code, race.filter((x) => x.declined).length], [1, code(2), 5]);
  assert.equal((await g("/api/me")).points + (await h("/api/me")).points, 38000, "paid once");
  // enough for one, two in stock
  ok(await admin(C, { amount: 1, codes: `${code(5)}\n${code(6)}` }), "add");
  const k = client(GB); ok(await k("/api/auth/signup", { email: `giftk${run}@t.co`, password: "secret1" }), "join"); ok(await give((await k("/api/me")).user.id, 1300), "points");
  assert.equal((await Promise.all([buy(k, 100, 1250), buy(k, 100, 1250)])).filter((x) => x.code).length, 1, "can't overspend");
  assert.equal((await k("/api/me")).points, 50);

  const list = await admin(C);
  assert.equal(list.codes.find((x) => x.code === code(1)).email, `giftg${run}@t.co`);
  const free = list.codes.filter((x) => !x.redeemed_at);
  assert.equal((await admin(C, { codeId: list.codes.find((x) => x.redeemed_at).id }, "DELETE")).status, 409, "used codes stay");
  assert.equal((await admin(`${P}/${id}`, { kind: "payout" }, "PATCH")).status, 409);
  assert.equal((await admin(`${P}/${id}`, { currency: "USD" }, "PATCH")).status, 409);
  assert.equal((await admin(`${P}/${id}`, undefined, "DELETE")).status, 409, "unused codes aren't lost");
  ok(await admin(`${P}/${id}`, { points_per_credit: 2000, countries: ["gb", "ie"] }, "PATCH"), "edit");
  await no(await buy(h, 1000, 12500), /20,000/);
  ok(await admin(`/api/admin/users/${hid}`, { banned: true }, "PATCH"), "suspend");
  assert.equal((await buy(h, 1000, 20000)).status, 403);
  for (const x of free) ok(await admin(C, { codeId: x.id }, "DELETE"), "remove");
  const aw = (await admin("/api/admin/withdrawals")).withdrawals.find((x) => x.id === got.id);
  assert.deepEqual([aw.status, aw.code, aw.amount_cents, aw.currency], ["paid", code(1), 200, "GBP"]);
  ok(await admin(`${P}/${id}`, undefined, "DELETE"), "delete");
  assert.ok((await g("/api/wallet")).giftCards.some((x) => x.code === code(1)), "members keep their codes");
  const conv = await admin(P, { name: "Steam", field_label: "Email", min_points: 1000 });
  ok(await admin(`${P}/${conv.id}`, { kind: "giftcard", currency: "EUR", points_per_credit: 1000 }, "PATCH"), "existing option becomes instant");
  ok(await admin(`${P}/${conv.id}`, undefined, "DELETE"), "clean up");
}

// ---- automatic LTC cash-outs (stand-in for Plisio) ----
if (process.env.PLISIO_MOCK) {
  const { createServer } = await import("node:http"), net = await import("node:net");
  const sends = []; let mode = "ok", balance = "5", price = "100", viaProxy = 0;
  const mock = createServer(async (q, a) => {
    const u = new URL(q.url, "http://x"), p = Object.fromEntries(u.searchParams);
    const out = (c, d) => { a.writeHead(c, { "Content-Type": "application/json" }); a.end(JSON.stringify(d)); };
    if (p.api_key !== "test-plisio-key") return out(401, { status: "error", data: { message: "Wrong key " + p.api_key, code: 1 } });
    if (u.pathname === "/balances/LTC") return out(200, { status: "success", data: { psys_cid: "LTC", currency: "LTC", balance } });
    if (u.pathname === "/currencies/USD") return out(200, { status: "success", data: [{ cid: "BTC", price_usd: "60000" }, { cid: "LTC", price_usd: price }] });
    sends.push(p);
    await new Promise((r) => setTimeout(r, 60));
    if (mode === "refuse") return out(422, { status: "error", data: { message: '{"to":["Bad things"]}', code: 115 } });
    if (mode === "lost") return a.destroy();
    if (mode === "500") return out(500, { status: "error", data: { message: "oops" } });
    out(200, { status: "success", data: { id: "op" + sends.length, status: "completed", tx_url: "https://example.org/tx/" + sends.length } });
  }).listen(3998);
  const proxy = createServer().on("connect", (q, sock) => { viaProxy++; const [h, p] = q.url.split(":"); const o = net.connect(+p, h, () => { sock.write("HTTP/1.1 200 OK\r\n\r\n"); o.pipe(sock); sock.pipe(o); }); for (const x of [o, sock]) x.on("error", () => {}); }).listen(3997);
  const C = "/api/admin/crypto", put = (b) => admin(C, b, "PUT");
  const B = "123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz";
  const { createHash, randomBytes } = await import("node:crypto"), sha = (x) => createHash("sha256").update(x).digest();
  const addr = (v = 0x30) => { const b = Buffer.concat([Buffer.from([v]), randomBytes(20)]); let n = BigInt("0x" + Buffer.concat([b, sha(sha(b)).subarray(0, 4)]).toString("hex")), s = ""; while (n) { s = B[Number(n % 58n)] + s; n /= 58n; } return (v ? "" : "1") + s; };
  const { id: mid } = await admin("/api/admin/payout-methods", { name: `LTC${run}`, field_label: "LTC address", min_points: 250 });
  const mk = async (n, pts = 30000) => { const c = client(); ok(await c("/api/auth/signup", { email: `ltc${n}${run}@t.co`, password: "secret1" }), "join"); c.id = (await c("/api/me")).user.id; ok(await admin(`/api/admin/users/${c.id}`, { adjust: pts, reason: "x" }, "PATCH"), "pts"); c.addr = addr(); return c; };
  const ask = (c, points = 1000, account = c.addr) => c("/api/wallet/withdraw", { methodId: mid, points, account });
  const row = async (id) => (await admin("/api/admin/withdrawals")).withdrawals.find((w) => w.id === id);
  const m = await mk("m", 90000);
  assert.equal((await m(C)).status, 403); assert.equal((await m("/api/admin/withdrawals/1/send", {})).status, 403);
  ok(await put({ enabled: false, key: "", proxy: "", method_id: null }), "start clean");
  assert.equal((await put({ enabled: true })).status, 400, "needs key and option");
  ok(await put({ key: "bad-secret", method_id: mid }), "wrong key saved");
  const no = await put({ enabled: true }); assert.equal(no.status, 400); assert.ok(!JSON.stringify(no).includes("bad-secret"), "key never shown");
  ok(await put({ key: "test-plisio-key", proxy: "http://u:p@127.0.0.1:3997", max_cents: 500, day_cents: 1000, first_waits: true }), "set up");
  let r = await ask(m); assert.ok(r.id && !r.sent); assert.equal(sends.length, 0, "off: by hand");
  ok(await put({ enabled: true }), "on");
  const see = await admin(C + "?balance=1"); assert.deepEqual([see.balance, see.hasKey, see.hasProxy], [5, true, true]); assert.ok(!/test-plisio|3997/.test(JSON.stringify(see)), "secrets stay on the server"); assert.ok(viaProxy > 0, "goes through the relay");
  for (const bad of ["me@x.co", "LQ" + "1".repeat(30), addr(0), addr(5), m.addr.slice(0, -1) + (m.addr.endsWith("a") ? "b" : "a"), "ltc1qw508d6qejxtdg4y5r3zarvary0c5xw7kgmn4n8"]) assert.equal((await ask(m, 1000, bad)).status, 400, bad);
  // first cash-out waits, the admin sends it, the next one goes by itself
  r = await ask(m); assert.ok(r.id && !r.sent); assert.match((await row(r.id)).auto_note, /First/);
  let s1 = await admin(`/api/admin/withdrawals/${r.id}/send`, {}); assert.equal(s1.ltc, "0.01000000"); assert.equal((await row(r.id)).status, "paid");
  assert.equal((await admin(`/api/admin/withdrawals/${r.id}/send`, {})).status, 409, "once"); assert.equal(sends.length, 1);
  assert.deepEqual([sends[0].to, sends[0].amount, sends[0].currency, sends[0].type], [m.addr, "0.01000000", "LTC", "cash_out"]);
  assert.equal((await ask(m, 9e6, "ltc1qw508d6qejxtdg4y5r3zarvary0c5xw7kgmn4n9")).status, 409, "ltc1 is accepted (only the balance is too low)");
  r = await ask(m, 2000, addr(0x32)); assert.equal(r.sent.ltc, "0.02000000"); let w = await row(r.id);
  assert.deepEqual([w.status, w.auto_state, w.note], ["paid", "sent", "0.02000000 LTC sent"]); assert.equal((await m("/api/wallet")).withdrawals[0].tx_url, "https://example.org/tx/2");
  // limits
  const held = async (why, pts = 1000, c = m, a) => { const n = sends.length, x = await ask(c, pts, a); assert.ok(x.id && !x.sent, JSON.stringify(x)); const y = await row(x.id); assert.equal(y.status, "pending"); assert.match(y.auto_note, why); assert.equal(sends.length, n); return x.id; };
  await held(/per payout/, 6000);
  const o = await mk("o"); await held(/address first/, 1000, o, m.addr);
  // 24 hours: $3 used of $10; five $4 requests at once → only one fits
  const many = await Promise.all([1, 2, 3, 4, 5].map(() => ask(m, 4000))); assert.equal(many.filter((x) => x.sent).length, 1, "daily limit holds under a rush");
  ok(await put({ day_cents: 500000, max_cents: 50000 }), "raise");
  // problems before sending: nothing goes out and the points stay in the request
  balance = "0.001"; await held(/Not enough/); balance = "5"; price = "0.5"; await held(/price/); price = "100";
  mode = "refuse"; r = await ask(m); w = await row(r.id); assert.deepEqual([w.status, w.auto_state], ["pending", ""]); assert.match(w.auto_note, /Bad things/);
  mode = "ok"; ok(await admin(`/api/admin/withdrawals/${r.id}/send`, {}), "send after a refusal");
  // unclear answer: never sent again by itself
  for (const bad of ["lost", "500"]) {
    mode = bad; r = await ask(m); w = await row(r.id); assert.deepEqual([w.status, w.auto_state], ["pending", "check"], bad); const n = sends.length;
    mode = "ok"; assert.equal((await admin(`/api/admin/withdrawals/${r.id}/send`, {})).status, 409); assert.equal(sends.length, n, "not twice");
    if (bad === "lost") { ok(await admin(`/api/admin/withdrawals/${r.id}/send`, { again: true }), "admin says it didn't go out"); assert.equal(sends.length, n + 1); }
    else ok(await admin(`/api/admin/withdrawals/${r.id}`, { status: "paid" }, "PATCH"), "admin found it");
  }
  // two presses at once
  await put({ enabled: false }); r = await ask(m); const c0 = sends.length;
  const two = await Promise.all([1, 2, 3].map(() => admin(`/api/admin/withdrawals/${r.id}/send`, {}))); assert.equal(two.filter((x) => x.ltc).length, 1); assert.equal(sends.length, c0 + 1);
  for (const x of (await admin("/api/admin/withdrawals")).withdrawals.filter((x) => x.method_name === `LTC${run}` && x.status === "pending")) ok(await admin(`/api/admin/withdrawals/${x.id}`, { status: "rejected" }, "PATCH"), "tidy");
  const spent = sends.length; assert.ok(spent > 5);
  ok(await put({ key: "", proxy: "", method_id: null }), "reset"); ok(await admin(`/api/admin/payout-methods/${mid}`, undefined, "DELETE"), "gone");
  mock.close(); proxy.close(); mock.closeAllConnections();
}

// --- Virtual Game Card and local currency (time is moved in the database) ---
{
  const { default: pg } = await import("pg");
  const db = new pg.Client({ connectionString: process.env.DATABASE_URL }); await db.connect();
  const sql = async (t, p) => (await db.query(t, p)).rows;
  const C = "/api/admin/cards";
  const mk = async (tag, points) => {
    const c = client(); const email = `vgc${tag}${run}@t.co`;
    await sql("UPDATE quiz_settings SET enabled = false"); ok(await c("/api/auth/signup", { email, password: "secret1" }), "vgc member");
    c.id = (await c("/api/me")).user.id;
    c.give = (n) => admin(`/api/admin/users/${c.id}`, { adjust: n, reason: "t" }, "PATCH");
    if (points) ok(await c.give(points), "points");
    c.me = () => c("/api/me"); c.fees = async () => (await sql("SELECT delta::float8 AS d FROM points_ledger WHERE user_id = $1 AND kind = 'card' ORDER BY id", [c.id])).map((x) => x.d);
    c.card = async () => { const d = await c("/api/card"); return { number: d.number, exp: d.exp && `${d.exp.slice(5, 7)}/${d.exp.slice(8)}/${d.exp.slice(2, 4)}`, pin: d.pin }; };
    c.back = (weeks) => sql(`UPDATE vgc_cards SET valid_until = valid_until - ($2 * interval '7 days') WHERE user_id = $1`, [c.id, weeks]); // moves the Friday
    return c;
  };
  const tier = (c, credits) => sql("INSERT INTO offer_conversions (offerwall_id, txn_id, kind, user_id, points, in_wall) SELECT (SELECT min(id) FROM offerwalls), 'v' || $1::text || '-' || g, 'credit', $1::int, 1, true FROM generate_series(1, $2::int) g", [c.id, credits]);
  const a1 = await mk("a", 5000);
  assert.equal((await a1.me()).card, null, "off: no card"); assert.equal((await a1("/api/card", { action: "activate", fee: 1000 })).status, 409);
  assert.equal((await a1(C)).status, 403); assert.equal((await a1(C, VGC, "PUT")).status, 403); assert.equal((await a1(C, { userId: String(a1.id), action: "activate" })).status, 403);
  for (const bad of [{ ...VGC, renewal: -1 }, { ...VGC, activation: [1, 2, 3] }, { ...VGC, enabled: "x" }]) assert.equal((await admin(C, bad, "PUT")).status, 400);
  ok(await admin(C, VGC, "PUT"), "cards on"); assert.deepEqual((await client()("/api/public/stats")).card, { activation: VGC.activation, renewal: 250 });
  const pm = await admin("/api/admin/payout-methods", { name: `VGC${run}`, field_label: "Email", min_points: 100 }); ok(pm, "option");
  const mid = pm.id ?? (await admin("/api/admin/payout-methods")).methods.find((x) => x.name === `VGC${run}`).id;
  const pay = (c, card, points = 100) => c("/api/wallet/withdraw", { methodId: mid, points, account: "x@y.co", card });

  // activating
  let me = await a1.me(); assert.deepEqual([me.card.state, me.card.fee, me.card.renewal, me.card.exp], ["inactive", 1000, 250, null]);
  assert.equal((await a1("/api/card")).status, 409, "details only once activated"); assert.match((await pay(a1, {})).declined, /isn't activated/);
  assert.ok((await a1("/api/notifications")).items.some((x) => x.kind === "card_ready"));
  assert.equal((await a1("/api/card", { action: "activate", fee: 0 })).status, 409, "the fee must be the one shown");
  const five = await Promise.all([1, 2, 3, 4, 5].map(() => a1("/api/card", { action: "activate", fee: 1000 }))); assert.equal(five.filter((x) => x.status === 200).length, 1); assert.deepEqual(await a1.fees(), [-1000], "charged once");
  me = await a1.me(); assert.deepEqual([me.points, me.card.state], [4000, "active"]);
  assert.equal(new Date(`${me.card.exp}T12:00:00Z`).getUTCDay(), 5, "a Friday"); const away = (Date.parse(`${me.card.exp}T12:00:00Z`) - Date.now()) / 864e5; assert.ok(away > 4 && away < 12.6, `first renewal in ${away} days`);
  const card = await a1.card(); assert.match(card.number, /^0012\d{12}$/); assert.match(card.pin, /^\d{4}$/);
  assert.ok([...card.number].reverse().reduce((s, c, i) => { const d = c * (i % 2 ? 2 : 1); return s + (d > 9 ? d - 9 : d); }, 0) % 10, "never a valid bank card number");
  assert.ok(!JSON.stringify([await admin(C), await admin("/api/admin/users")]).includes(card.number), "the admin never gets the full number"); assert.ok(!(await sql("SELECT pin_enc FROM vgc_cards WHERE user_id = $1", [a1.id]))[0].pin_enc.includes(card.pin));

  // paying
  const other = await mk("o", 5000); ok(await other("/api/card", { action: "activate", fee: 1000 }), "other card"); const oc = await other.card();
  assert.match((await pay(a1, oc)).declined, /wrong/, "somebody else's card"); assert.equal((await a1.me()).points, 4000, "nothing taken");
  let p = await pay(a1, { number: card.number.replace(/(.{4})/g, "$1 "), exp: card.exp, pin: card.pin }); assert.ok(p.id && !p.declined, "approved"); assert.equal((await a1.me()).points, 3900);
  assert.equal((await pay(a1, card, 9999)).status, 409, "more than the balance"); assert.equal((await a1.me()).points, 3900);
  const wrong = { ...card, pin: String((Number(card.pin) + 1) % 10000).padStart(4, "0") };
  for (let i = 1; i <= 5; i++) assert.match((await pay(a1, wrong)).declined, i < 5 ? /wrong/ : /Too many/, `try ${i}`);
  assert.match((await pay(a1, card)).declined, /Too many/, "locked, even with the right card");
  await sql("UPDATE vgc_cards SET locked_until = now() - interval '1 minute' WHERE user_id = $1", [a1.id]); assert.ok((await pay(a1, card)).id, "works again"); assert.equal((await a1.me()).points, 3800);

  // Fridays: three missed ones, asked for by many at once, are taken once each
  const exp0 = (await a1.me()).card.exp; await a1.back(3); await Promise.all([1, 2, 3, 4, 5, 6].map(() => a1.me())); me = await a1.me();
  const n1 = (await a1.fees()).length - 1; assert.ok(n1 === 2 || n1 === 3, `renewals ${n1}`); assert.equal(me.points, 3800 - n1 * 250); assert.ok(me.card.exp <= exp0 && Date.parse(`${me.card.exp}T23:59:59-08:00`) > Date.now() && me.card.state === "active");
  // without the points: below zero once, then no more fees
  const b1 = await mk("b", 1100); ok(await b1("/api/card", { action: "activate", fee: 1000 }), "b"); const bc = await b1.card(); await b1.back(5);
  me = await b1.me(); assert.deepEqual([me.points, me.card.state], [-150, "stopped"]); await b1.back(9); me = await b1.me(); assert.deepEqual([me.points, (await b1.fees()).length], [-150, 2], "one unpaid fee only");
  assert.match((await pay(b1, bc)).declined, /below zero/); ok(await b1.give(149), "almost"); assert.equal((await b1.me()).card.state, "stopped"); ok(await b1.give(301), "earned back");
  me = await b1.me(); assert.deepEqual([me.points, me.card.state], [300, "active"]); assert.ok((await pay(b1, await b1.card())).id, "same card, new EXP");
  // members who are away are charged by the sweep, suspended and blocked ones aren't
  const s1 = await mk("s", 2000), s2 = await mk("t", 2000), s3 = await mk("u", 2000);
  for (const c of [s1, s2, s3]) { ok(await c("/api/card", { action: "activate", fee: 1000 }), "sweep"); await c.back(2); }
  await sql("UPDATE users SET banned = true WHERE id = $1", [s2.id]); await sql("UPDATE vgc_cards SET blocked = true WHERE user_id = $1", [s3.id]); const sw = await admin(C); ok(sw, "sweep");
  assert.ok((await s1.fees()).length > 1); assert.deepEqual([(await s2.fees()).length, (await s3.fees()).length], [1, 1]);
  assert.match((await pay(s3, {})).declined, /blocked/); ok(await admin(C, { userId: String(s3.id), action: "unblock" }), "unblock");
  const old = await s3.card(); ok(await admin(C, { userId: String(s3.id), action: "new" }), "new number"); assert.match((await pay(s3, old)).declined, /wrong/); assert.ok((await pay(s3, await s3.card())).id);

  // ranks, cancelling
  const g = await mk("g", 1000); await tier(g, 25); me = await g.me(); assert.equal(me.card.fee, 200, "Gold"); ok(await g("/api/card", { action: "activate", fee: 200 }), "gold"); assert.equal((await g.me()).points, 800);
  const pl = await mk("p"); await tier(pl, 40); me = await pl.me(); assert.equal(me.card.fee, 0, "Platinum"); ok(await pl("/api/card", { action: "activate", fee: 0 }), "free"); assert.equal((await pl.me()).points, 0);
  ok(await pl("/api/card", { action: "cancel" }), "cancel"); me = await pl.me(); assert.deepEqual([me.card.state, me.card.fee], ["inactive", 250], "again: not cheaper than a renewal");
  await pl.back(4); assert.equal((await pl.fees()).length, 0, "cancelled: no renewals"); assert.equal((await pl("/api/card", { action: "activate", fee: 250 })).status, 409, "no points");
  const poor = await mk("x", 999); await poor.me(); assert.equal((await poor("/api/card", { action: "activate", fee: 1000 })).status, 409); ok(await admin(C, { userId: String(poor.id), action: "activate" }), "free from the admin"); me = await poor.me(); assert.deepEqual([me.points, me.card.state], [999, "active"]);

  // switched off for a while: those Fridays are free
  ok(await admin(C, { ...VGC, enabled: false }, "PUT"), "off"); await poor.back(3); ok(await pay(poor, undefined), "no card needed"); ok(await admin(C, VGC, "PUT"), "on"); assert.deepEqual([(await poor.me()).points, (await poor.fees()).length], [899, 0]);

  // currency of the country, points stay the same
  if (process.env.FX_MOCK) {
    for (const [cc, cur, rate] of [["de", "EUR", 0.9], ["jp", "JPY", 150], ["us", "USD", 1], ["aq", "USD", 1]]) { await sql("UPDATE users SET country = $2 WHERE id = $1", [poor.id, cc]); me = await poor.me(); assert.deepEqual([me.fx, me.points], [{ currency: cur, rate }, 899], cc); }
  } else assert.deepEqual((await poor.me()).fx, { currency: "USD", rate: 1 });
  ok(await admin(`/api/admin/withdrawals/${p.id}`, { status: "rejected" }, "PATCH"), "tidy");
  await db.end();
}

console.log("E2E OK — all assertions passed");
