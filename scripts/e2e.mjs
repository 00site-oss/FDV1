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
assert.equal((await a("/api/admin/tasks")).status, 403);
assert.equal((await a("/api/admin/tasks", { title: "x" })).status, 403);

// ---- admin creates a browse-and-find task ----
const good = {
  title: `Task ${run}`, description: "d", instructions: "Do the steps.",
  searchPhrase: "example domain", startUrl: "https://www.example.com", targetUrl: "https://example.com/",
  findPrompt: "What is the page heading?", findAnswer: "Example Domain",
  rewardPoints: 2.5, timeLimitSeconds: 600,
};
const created = await admin("/api/admin/tasks", good);
ok(created, "create task");
const tid = created.id;
for (const [bad, why] of [
  [{ title: "" }, "title"], [{ searchPhrase: "" }, "phrase"], [{ targetUrl: "" }, "target"],
  [{ targetUrl: "ftp://x.com/a" }, "scheme"], [{ targetUrl: "https://other.org/a" }, "different site"],
  [{ targetUrl: "https://example.com/" + "a".repeat(100) }, "url > 100"],
  [{ findAnswer: "x".repeat(101) }, "answer > 100"], [{ findPrompt: "" }, "prompt"], [{ findAnswer: "" }, "answer"],
]) assert.equal((await admin("/api/admin/tasks", { ...good, ...bad })).status, 400, `rejects ${why}`);
assert.equal((await a("/api/admin/tasks", good)).status, 403, "users cannot create tasks");

// user sees the card; nothing is offered until admin initiates
let list = await a("/api/tasks");
const card = list.tasks.find((t) => t.id === tid);
assert.ok(card && card.offer_id === null, "card visible, no offer yet");
assert.ok(!JSON.stringify(list).includes("Example Domain"), "answer never in task list");
assert.equal((await a(`/api/tasks/${tid}`)).state, "waiting");

// admin initiates -> both users get an offer
const init = await admin(`/api/admin/tasks/${tid}/initiate`, {});
ok(init, "initiate");
assert.ok(init.offered >= 2);
assert.equal((await admin(`/api/admin/tasks/${tid}/initiate`, {})).offered, 0, "no duplicate offers");
const sa = await a(`/api/tasks/${tid}`);
assert.equal(sa.state, "offered");
const offerA = sa.offer.id;
const offerB = (await b(`/api/tasks/${tid}`)).offer.id;
assert.equal(sa.pay.rank, undefined, "no rank in pay info");

// can't work the task before accepting; can't touch someone else's offer
assert.equal((await a(`/api/offers/${offerA}`)).status, 409);
assert.equal((await a(`/api/offers/${offerA}/checkpoint`, { step: "search", value: "example domain" })).status, 409);
assert.equal((await b(`/api/offers/${offerA}/respond`, { action: "accept" })).status, 409);

// A accepts
ok(await a(`/api/offers/${offerA}/respond`, { action: "accept" }), "accept");
assert.equal((await a(`/api/offers/${offerA}/respond`, { action: "accept" })).status, 409, "cannot respond twice");
const w = await a(`/api/offers/${offerA}`);
ok(w, "get task");
assert.equal(w.task.fieldLimit, 100);
assert.deepEqual(w.checkpoints, { searched: false, opened: false, copied: false });
const wire = JSON.stringify(w);
assert.ok(!wire.includes("Example Domain") && !wire.includes("example.com/\""), "target url / answer never sent to client");
assert.equal((await b(`/api/offers/${offerA}`)).status, 404, "other users cannot read my offer");

// checkpoints must happen in order and be correct
assert.equal((await a(`/api/offers/${offerA}/checkpoint`, { step: "open", value: "https://example.com" })).status, 409, "open before search");
assert.equal((await a(`/api/offers/${offerA}/checkpoint`, { step: "copy", value: "https://example.com/" })).status, 409, "copy before open");
assert.equal((await a(`/api/offers/${offerA}/checkpoint`, { step: "search", value: "cats" })).status, 422, "wrong search");
ok(await a(`/api/offers/${offerA}/checkpoint`, { step: "search", value: "  Best EXAMPLE   domain please " }), "search checkpoint");
assert.equal((await a(`/api/offers/${offerA}/checkpoint`, { step: "open", value: "https://evil.com" })).status, 422, "open wrong site");
ok(await a(`/api/offers/${offerA}/checkpoint`, { step: "open", value: "https://example.com/" }), "open checkpoint");
assert.equal((await a(`/api/offers/${offerA}/checkpoint`, { step: "copy", value: "https://example.com/other" })).status, 422, "copy wrong page");
ok(await a(`/api/offers/${offerA}/checkpoint`, { step: "copy", value: "http://www.example.com" }), "copy checkpoint (http/www/slash tolerant)");
assert.deepEqual((await a(`/api/offers/${offerA}`)).checkpoints, { searched: true, opened: true, copied: true });

// submit: B can't, limits, wrong answers (counted), then right
assert.equal((await b(`/api/offers/${offerA}/submit`, { url: "https://example.com", answer: "Example Domain" })).status, 404);
assert.equal((await a(`/api/offers/${offerA}/submit`, { url: "", answer: "x" })).status, 400);
assert.equal((await a(`/api/offers/${offerA}/submit`, { url: "https://example.com/" + "a".repeat(100), answer: "x" })).status, 400, "url limit 100");
assert.equal((await a(`/api/offers/${offerA}/submit`, { url: "https://example.com", answer: "x".repeat(101) })).status, 400, "answer limit 100");
const wrong1 = await a(`/api/offers/${offerA}/submit`, { url: "https://example.com", answer: "nope" });
assert.equal(wrong1.status, 422); assert.match(wrong1.error, /answer/i);
const wrong2 = await a(`/api/offers/${offerA}/submit`, { url: "https://example.com/zzz", answer: "Example Domain" });
assert.equal(wrong2.status, 422); assert.match(wrong2.error, /URL/);
assert.equal((await a(`/api/offers/${offerA}`)).offer.attempts, 2, "wrong attempts are counted");
const sub = await a(`/api/offers/${offerA}/submit`, { url: "https://example.com/", answer: "  example   domain " });
ok(sub, "submit");
assert.deepEqual([sub.reward, sub.base, sub.bonus], [2.5, 2.5, 0], "pays base, no rank multiplier");
assert.equal((await a(`/api/offers/${offerA}/submit`, { url: "https://example.com", answer: "Example Domain" })).status, 409, "cannot submit twice");
assert.equal((await a("/api/me")).points, 3.5, "signup bonus 1 + 2.50");

// B declines
ok(await b(`/api/offers/${offerB}/respond`, { action: "decline" }), "decline");

// profile has no rating / rank any more
const pa = await a("/api/profile");
ok(pa, "profile");
assert.equal(pa.rating, undefined); assert.equal(pa.ranks, undefined); assert.equal(pa.pay, undefined);
assert.equal(pa.points, 3.5);
assert.equal(pa.history.length, 1);

// 5 wrong tries end the task
ok(await admin(`/api/admin/tasks/${tid}/initiate`, {}), "initiate 2");
const o2 = (await a(`/api/tasks/${tid}`)).offer.id;
ok(await a(`/api/offers/${o2}/respond`, { action: "accept" }), "accept 2");
ok(await a(`/api/offers/${o2}/checkpoint`, { step: "search", value: "example domain" }), "s2");
ok(await a(`/api/offers/${o2}/checkpoint`, { step: "open", value: "https://example.com" }), "o2");
ok(await a(`/api/offers/${o2}/checkpoint`, { step: "copy", value: "https://example.com" }), "c2");
for (let i = 0; i < 5; i++) assert.equal((await a(`/api/offers/${o2}/submit`, { url: "https://example.com", answer: "bad" })).status, 422);
assert.equal((await a(`/api/offers/${o2}/submit`, { url: "https://example.com", answer: "Example Domain" })).status, 409, "ended after 5 wrong tries");

// submit is refused until all checkpoints are done
ok(await admin(`/api/admin/tasks/${tid}/initiate`, {}), "initiate 3");
const o3 = (await a(`/api/tasks/${tid}`)).offer.id;
ok(await a(`/api/offers/${o3}/respond`, { action: "accept" }), "accept 3");
assert.equal((await a(`/api/offers/${o3}/submit`, { url: "https://example.com", answer: "Example Domain" })).status, 409, "checkpoints required");

// bonus event adds a fixed amount (no multiplier)
assert.equal((await a("/api/admin/bonuses", { label: "x", amount: 5 })).status, 403);
const bonus = await admin("/api/admin/bonuses", { label: "Weekend boost", amount: 5 });
ok(bonus, "create bonus");
assert.equal((await a(`/api/tasks/${tid}`)).pay.bonus, 5);
ok(await a(`/api/offers/${o3}/checkpoint`, { step: "search", value: "example domain" }), "s3");
ok(await a(`/api/offers/${o3}/checkpoint`, { step: "open", value: "https://example.com" }), "o3");
ok(await a(`/api/offers/${o3}/checkpoint`, { step: "copy", value: "https://example.com" }), "c3");
const s3 = await a(`/api/offers/${o3}/submit`, { url: "https://example.com", answer: "Example Domain" });
ok(s3, "submit 3");
assert.deepEqual([s3.base, s3.bonus, s3.reward], [2.5, 5, 7.5]);
assert.equal((await a("/api/me")).points, 3.5 + 7.5);
ok(await admin(`/api/admin/bonuses/${bonus.id}`, { active: false }, "PATCH"), "bonus off");
ok(await admin(`/api/admin/bonuses/${bonus.id}`, undefined, "DELETE"), "delete bonus");

// browse proxy: needs an active, searched offer and stays on the task's site
assert.equal((await anon(`/api/browse?offer=${offerA}&url=https://example.com`)).status, 401);
assert.equal((await b(`/api/browse?offer=${offerA}&url=https://example.com`)).status, 403, "not my offer");
assert.equal((await a(`/api/browse?offer=${offerA}&url=https://example.com`)).status, 403, "offer finished");
ok(await admin(`/api/admin/tasks/${tid}/initiate`, {}), "initiate 4");
const o4 = (await a(`/api/tasks/${tid}`)).offer.id;
ok(await a(`/api/offers/${o4}/respond`, { action: "accept" }), "accept 4");
assert.equal((await a(`/api/browse?offer=${o4}&url=https://example.com`)).status, 403, "must search first");
ok(await a(`/api/offers/${o4}/checkpoint`, { step: "search", value: "example domain" }), "s4");
assert.equal((await a(`/api/browse?offer=${o4}&url=https://google.com`)).status, 403, "other site blocked");
assert.equal((await a(`/api/browse?offer=${o4}&url=file:///etc/passwd`)).status, 400, "file scheme blocked");
await admin("/api/admin/tasks", { ...good, title: "local", startUrl: "http://localhost:9/", targetUrl: "http://localhost:9/x" });
assert.equal((await a(`/api/browse?offer=${o4}&url=http://example.com.evil.com/`)).status, 403, "lookalike host blocked");
ok(await a(`/api/offers/${o4}/quit`, {}), "quit");

// admin views
const act = await admin("/api/admin/offers");
assert.ok(act.offers.some((o) => o.submitted_answer === "example   domain" || o.submitted_answer?.toLowerCase().includes("example")));
const us = await admin("/api/admin/users");
assert.ok(us.users.some((u) => u.email === `a${run}@t.co`) && us.users[0].overall === undefined);

console.log("E2E OK — all assertions passed");
