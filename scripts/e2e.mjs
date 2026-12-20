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

// new users start with an Overall Score of 0 (no fixed signup points)
ok(await a("/api/auth/signup", { email: `a${run}@t.co`, password: "secret1" }), "signup a");
ok(await b("/api/auth/signup", { email: `b${run}@t.co`, password: "secret1" }), "signup b");
assert.equal((await a("/api/me")).points, 0, "no fixed signup points");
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
  timeLimitSeconds: 600,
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
assert.equal(sa.pay, undefined, "no fixed pay info");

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
// 2 wrong tries → 100% − 20% = 80% → Correct (pass mark is 80%)
assert.deepEqual([sub.pct, sub.correct], [0.8, true], "80% counts as correct");
// (1 − 0) + (5 × 0.80) + 0 = 5
assert.equal(sub.score, 5);
assert.equal((await a(`/api/offers/${offerA}/submit`, { url: "https://example.com", answer: "Example Domain" })).status, 409, "cannot submit twice");
assert.equal((await a("/api/me")).points, 5, "Overall Score formula");

// B declines
ok(await b(`/api/offers/${offerB}/respond`, { action: "decline" }), "decline");

// profile has no rating / rank any more
const pa = await a("/api/profile");
ok(pa, "profile");
assert.equal(pa.rating, undefined); assert.equal(pa.ranks, undefined); assert.equal(pa.pay, undefined);
assert.equal(pa.points, 5);
assert.equal(pa.breakdown.acceptance, 5, "acceptance awarded on first accept");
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
// abandoned = Error at 0%: (1 − 1) + 5 × 0.8 + 0 = 4
assert.equal((await a("/api/me")).points, 4);

// submit is refused until all checkpoints are done
ok(await admin(`/api/admin/tasks/${tid}/initiate`, {}), "initiate 3");
const o3 = (await a(`/api/tasks/${tid}`)).offer.id;
ok(await a(`/api/offers/${o3}/respond`, { action: "accept" }), "accept 3");
assert.equal((await a(`/api/offers/${o3}/submit`, { url: "https://example.com", answer: "Example Domain" })).status, 409, "checkpoints required");

// perfect task → 100%
assert.equal((await a("/api/admin/bonuses", { label: "x", amount: 5 })).status, 404, "bonus events removed");
ok(await a(`/api/offers/${o3}/checkpoint`, { step: "search", value: "example domain" }), "s3");
ok(await a(`/api/offers/${o3}/checkpoint`, { step: "open", value: "https://example.com" }), "o3");
ok(await a(`/api/offers/${o3}/checkpoint`, { step: "copy", value: "https://example.com" }), "c3");
const s3 = await a(`/api/offers/${o3}/submit`, { url: "https://example.com", answer: "Example Domain" });
ok(s3, "submit 3");
assert.deepEqual([s3.pct, s3.correct], [1, true]);
// (2 − 1) + 5 × 1.8 + 0 = 10
assert.equal((await a("/api/me")).points, 10);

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
// quit = Error at 0%: (2 − 2) + 9 = 9
assert.equal((await a("/api/me")).points, 9);

// admin views
const act = await admin("/api/admin/offers");
assert.ok(act.offers.some((o) => o.submitted_answer === "example   domain" || o.submitted_answer?.toLowerCase().includes("example")));
const us = await admin("/api/admin/users");
assert.ok(us.users.some((u) => u.email === `a${run}@t.co` && u.points === 9 && u.correct === 2 && u.errors === 2));

// ================= Cashout system =================
async function perfectTask(c) {
  const t = await admin("/api/admin/tasks", { ...good, title: `P ${Math.random()}` });
  const r = await admin(`/api/admin/tasks/${t.id}/initiate`, {});
  ok(r, "initiate");
  const off = (await c(`/api/tasks/${t.id}`)).offer.id;
  ok(await c(`/api/offers/${off}/respond`, { action: "accept" }), "accept");
  for (const [step, value] of [["search", "example domain"], ["open", "https://example.com"], ["copy", "https://example.com"]])
    ok(await c(`/api/offers/${off}/checkpoint`, { step, value }), step);
  const s = await c(`/api/offers/${off}/submit`, { url: "https://example.com", answer: "Example Domain" });
  ok(s, "submit");
  await admin(`/api/admin/tasks/${t.id}/archive`, { archived: true });
  return s.score;
}
const savingsNow = async () => (await admin("/api/admin/savings")).savings.balanceCents;
const sv0 = await savingsNow();

assert.equal((await a("/api/wallet/convert", { blocks: 1 })).status, 409, "score 9 < 10: cannot convert");
assert.equal((await a("/api/wallet")).maxBlocks, 0);
assert.equal(await perfectTask(a), 15, "(3 − 2) + 5 × 2.8 = 15");
let wa = await a("/api/wallet");
assert.equal(wa.maxBlocks, 1);
assert.equal(wa.giftCard.needed, 135);
assert.equal(wa.giftCard.fundsStatus.startsWith("Keep going") || wa.giftCard.fundsStatus === "Available", true);
assert.equal((await a("/api/wallet/convert", { blocks: 2 })).status, 409, "can't convert 20 of 15");
assert.equal((await a("/api/wallet/convert", { blocks: 0 })).status, 400);
const cv = await a("/api/wallet/convert", { blocks: 1 });
ok(cv, "convert 10");
assert.deepEqual([cv.converted, cv.receivedCents, cv.adminCents, cv.score], [10, 7, 3, 5]);
assert.equal((await a("/api/me")).points, 5);
assert.equal(await savingsNow(), sv0 + 3, "admin gets 30%");
assert.equal((await a("/api/wallet")).cashCents, 7, "user gets 70%");
assert.equal((await a("/api/admin/savings")).status, 403);
assert.equal((await admin("/api/admin/savings", { amount: 100 })).status, 405, "savings cannot be funded manually");

// promocode (one-time, from savings)
const svA = await savingsNow();
assert.equal((await admin("/api/admin/promocode", { code: "TOOBIG", amountCents: svA + 1, maxUses: 1 })).status, 409, "promo limited by savings");
let promoCreated = false;
const pr = await admin("/api/admin/promocode", { code: `P${run}`, amountCents: 1, maxUses: 2 });
if (pr.status === 200) {
  promoCreated = true;
  assert.equal(await savingsNow(), svA - 2, "promo reserved from savings");
  ok(await a("/api/wallet/promo", { code: `p${run}` }), "redeem promo");
  assert.equal((await a("/api/wallet/promo", { code: `P${run}` })).status, 409, "once per user");
  assert.equal((await a("/api/wallet")).cashCents, 8);
}
assert.equal((await admin("/api/admin/promocode", { code: "AGAIN", amountCents: 1, maxUses: 1 })).status, 409, "promo only once");
assert.equal((await b("/api/wallet/promo", { code: "WRONG" })).status, 404);

// giveaway (reserved from savings)
const svB = await savingsNow();
assert.equal((await admin("/api/admin/giveaways", { title: "big", targetScore: 5, rewardCents: svB + 1, maxWinners: 1, days: 7 })).status, 409);
const gv = await admin("/api/admin/giveaways", { title: "Reach 5 within 7 days", targetScore: 5, rewardCents: 1, maxWinners: 1, days: 7 });
ok(gv, "create giveaway");
assert.equal(await savingsNow(), svB - 1, "giveaway reserved");
assert.equal((await b(`/api/giveaways/${gv.id}/claim`, {})).status, 409, "b below target");
ok(await a(`/api/giveaways/${gv.id}/claim`, {}), "a claims giveaway");
assert.equal((await a(`/api/giveaways/${gv.id}/claim`, {})).status, 409, "only once");
assert.equal(await savingsNow(), svB - 1, "claim uses the reservation");

// $1 gift card: needs score > 150 AND savings ≥ $1
// (user a is suspended by the 90% completion rule by now, so a fresh user does the grind)
const c = client();
ok(await c("/api/auth/signup", { email: `c${run}@t.co`, password: "secret1" }), "signup c");
assert.equal((await c("/api/wallet/giftcard", {})).status, 409);
let score = (await c("/api/me")).points;
while ((await savingsNow()) < 100) {           // grind tasks and convert to fund savings
  while (score <= 10) score = await perfectTask(c);
  const blocks = (await c("/api/wallet")).maxBlocks;
  const r = await c("/api/wallet/convert", { blocks });
  ok(r, "convert");
  score = r.score;
}
assert.equal((await c("/api/wallet")).giftCard.fundsStatus, "Available");
while (score <= 150) score = await perfectTask(c);
const before = await savingsNow();
const gc = await c("/api/wallet/giftcard", {});
ok(gc, "claim gift card");
assert.equal((await c("/api/me")).points, Math.round((score - 150) * 100) / 100, "gift card uses 150 points");
assert.equal(await savingsNow(), before - 100, "gift card paid from savings");
const cards = (await admin("/api/admin/giftcards")).giftCards;
assert.equal(cards[0].status, "pending");
assert.equal((await admin(`/api/admin/giftcards/${cards[0].id}`, { status: "sent" }, "PATCH")).status, 400, "code required");
ok(await admin(`/api/admin/giftcards/${cards[0].id}`, { status: "sent", code: "GC-123" }, "PATCH"), "mark sent");
assert.equal((await c("/api/wallet")).giftCards[0].code, "GC-123");
console.log(`  cashout checks passed (promo created: ${promoCreated})`);

console.log("E2E OK — all assertions passed");
