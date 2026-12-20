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

// ---- admin creates a write & draw task ----
const ANSWER_TEXT = "The quick brown fox jumps over the lazy dog.\nIt was a sunny day.";
const square = (x, y, s) => [[[x, y], [x + s, y], [x + s, y + s], [x, y + s], [x, y]]];
const circle = (cx, cy, r) => [Array.from({ length: 60 }, (_, i) => [Math.round(cx + r * Math.cos((i / 59) * 2 * Math.PI)), Math.round(cy + r * Math.sin((i / 59) * 2 * Math.PI))])];
const good = {
  title: `Task ${run}`, description: "d", instructions: "Write the fox sentence and draw a square.",
  answerText: ANSWER_TEXT, answerDrawing: square(300, 200, 300), timeLimitSeconds: 600,
};
const created = await admin("/api/admin/tasks", good);
ok(created, "create task");
const tid = created.id;
for (const [bad, why] of [
  [{ title: "" }, "title"], [{ instructions: "" }, "instructions"],
  [{ answerText: "", answerDrawing: [] }, "no answer"], [{ answerText: "x".repeat(2001) }, "text > 2000"],
  [{ answerDrawing: "nope" }, "bad drawing"], [{ answerDrawing: [[[1, 2, 3]]] }, "bad point"],
  [{ timeLimitSeconds: 10 }, "time limit"],
]) assert.equal((await admin("/api/admin/tasks", { ...good, ...bad })).status, 400, `rejects ${why}`);
ok(await admin("/api/admin/tasks", { ...good, title: "text only", answerDrawing: [] }), "text-only task");
ok(await admin("/api/admin/tasks", { ...good, title: "draw only", answerText: "" }), "drawing-only task");
assert.equal((await a("/api/admin/tasks", good)).status, 403, "users cannot create tasks");

// task is open to every user right away (no admin "initiate"), for 1 hour
assert.ok(new Date(created.expires_at) - Date.now() > 59 * 60 * 1000, "open for 1 hour");
let list = await a("/api/tasks");
const card = list.tasks.find((t) => t.id === tid);
assert.ok(card && card.offer_id === null && card.expires_at, "card visible and startable");
assert.deepEqual([list.standing.accountScore, list.standing.badDays, list.standing.suspended], [100, 0, false], "Account Score starts at 100");
assert.ok(!JSON.stringify(list).includes("quick brown"), "answer never in task list");
const sa = await a(`/api/tasks/${tid}`);
assert.equal(sa.state, "open");
assert.ok(!JSON.stringify(sa).includes("quick brown"));
assert.equal((await admin(`/api/admin/tasks/${tid}/initiate`, {})).status, 404, "initiate removed");

// can't submit before starting
assert.equal((await a(`/api/offers/999999/submit`, { text: "x", drawing: square(0, 0, 5) })).status, 404);
assert.equal((await admin(`/api/tasks/${tid}/start`, {})).status, 403, "admins don't take tasks");

// A starts
const st = await a(`/api/tasks/${tid}/start`, {});
ok(st, "start");
const offerA = st.offer.id;
assert.equal((await a(`/api/tasks/${tid}/start`, {})).status, 409, "one attempt per task");
assert.equal((await a(`/api/tasks/${tid}`)).state, "in_progress");
const w = await a(`/api/offers/${offerA}`);
ok(w, "get task");
assert.deepEqual([w.task.hasText, w.task.hasDrawing, w.task.textLimit], [true, true, 2000]);
assert.ok(!JSON.stringify(w).includes("quick brown") && !JSON.stringify(w).includes("[300,200]"), "answer never sent to the user");
assert.equal((await b(`/api/offers/${offerA}`)).status, 404, "other users cannot read my offer");

// submit: validation, then a perfect match (same shape, other place and size; text case/spaces differ)
assert.equal((await b(`/api/offers/${offerA}/submit`, { text: ANSWER_TEXT, drawing: square(0, 0, 9) })).status, 404);
assert.equal((await a(`/api/offers/${offerA}/submit`, { text: "", drawing: square(0, 0, 9) })).status, 400, "text required");
assert.equal((await a(`/api/offers/${offerA}/submit`, { text: "hi", drawing: [] })).status, 400, "drawing required");
assert.equal((await a(`/api/offers/${offerA}/submit`, { text: "x".repeat(2001), drawing: square(0, 0, 9) })).status, 400, "text limit");
const sub = await a(`/api/offers/${offerA}/submit`, { text: "the QUICK brown fox jumps over the  lazy dog. it was a sunny day.", drawing: square(600, 400, 120) });
ok(sub, "submit");
assert.deepEqual([sub.textPct, sub.drawPct, sub.pct, sub.correct], [1, 1, 1, true], "perfect match");
// (1 − 0) + (5 × 1.0) + 0 = 6
assert.equal(sub.score, 6);
assert.equal((await a(`/api/offers/${offerA}/submit`, { text: ANSWER_TEXT, drawing: square(0, 0, 9) })).status, 409, "one submission only");
assert.equal((await a("/api/me")).points, 6, "Overall Score formula");
assert.equal((await a(`/api/tasks/${tid}`)).state, "done");
assert.equal((await a(`/api/tasks/${tid}/start`, {})).status, 409, "can't redo a task");

const pa = await a("/api/profile");
ok(pa, "profile");
assert.equal(pa.points, 6);
assert.equal(pa.breakdown.acceptance, 5, "acceptance awarded on first start");
assert.equal(pa.standing.accountScore, 100);
assert.equal(pa.history.length, 1);

const newTask = async (extra = {}) => {
  const t = await admin("/api/admin/tasks", { ...good, title: `T ${Math.random()}`, ...extra });
  ok(t, "create");
  return t.id;
};

// a poor match is an Error
const o2 = (await a(`/api/tasks/${await newTask()}/start`, {})).offer.id;
const s2 = await a(`/api/offers/${o2}/submit`, { text: "I like pizza and the beach.", drawing: circle(500, 375, 200) });
ok(s2, "submit 2");
assert.ok(s2.pct < 0.8 && s2.correct === false && s2.textPct < 0.5 && s2.drawPct < 0.8, `poor match is an error (${JSON.stringify(s2)})`);
const p2 = s2.pct;
const r2 = (n) => Math.round(n * 100) / 100;
// (1 − 1) + 5 × 1 + p2
assert.equal(s2.score, r2(5 + p2));

// leaving = Error at 0%
const o3 = (await a(`/api/tasks/${await newTask()}/start`, {})).offer.id;
ok(await a(`/api/offers/${o3}/quit`, {}), "quit");
assert.equal((await a(`/api/offers/${o3}/submit`, { text: ANSWER_TEXT, drawing: square(0, 0, 9) })).status, 409, "can't submit after leaving");
// (1 − 2) + 5 + p2
assert.equal((await a("/api/me")).points, r2(4 + p2));

// old routes are gone
assert.equal((await a(`/api/browse?offer=${o3}&url=https://example.com`)).status, 404);

// admin views
const act = await admin("/api/admin/offers");
const mine = act.offers.find((o) => o.id === offerA);
assert.equal(mine.submitted_text.startsWith("the QUICK"), true);
assert.equal(mine.submitted_drawing.length, 1);
assert.deepEqual([mine.text_pct, mine.draw_pct, mine.score_pct], [1, 1, 1]);
const tl = (await admin("/api/admin/tasks")).tasks.find((t) => t.id === tid);
assert.equal(tl.answer_text, ANSWER_TEXT);
const us = await admin("/api/admin/users");
assert.ok(us.users.some((u) => u.email === `a${run}@t.co` && u.points === r2(4 + p2) && u.correct === 1 && u.errors === 2));

// ================= Cashout system =================
async function perfectTask(c) {
  const t = await admin("/api/admin/tasks", { ...good, title: `P ${Math.random()}` });
  const started = await c(`/api/tasks/${t.id}/start`, {});
  ok(started, "start");
  const off = started.offer.id;
  const s = await c(`/api/offers/${off}/submit`, { text: ANSWER_TEXT, drawing: good.answerDrawing });
  ok(s, "submit");
  assert.equal(s.pct, 1);
  await admin(`/api/admin/tasks/${t.id}/archive`, { archived: true });
  return s.score;
}
const savingsNow = async () => (await admin("/api/admin/savings")).savings.balanceCents;
const sv0 = await savingsNow();

assert.equal((await a("/api/wallet/convert", { blocks: 1 })).status, 409, "score < 10: cannot convert");
assert.equal((await a("/api/wallet")).maxBlocks, 0);
assert.equal(await perfectTask(a), r2(10 + p2), "(2 − 2) + 5 × 2 + p2");
assert.equal(await perfectTask(a), r2(16 + p2), "(3 − 2) + 5 × 3 + p2");
let wa = await a("/api/wallet");
assert.equal(wa.maxBlocks, 1);
assert.deepEqual([wa.giftCard.haveCents, wa.giftCard.neededCents, wa.giftCard.pointsToConvert], [0, 100, 150], "gift card progress in USD");
assert.equal((await a("/api/wallet/convert", { blocks: 2 })).status, 409, "can't convert 20 of 16");
assert.equal((await a("/api/wallet/convert", { blocks: 0 })).status, 400);
const cv = await a("/api/wallet/convert", { blocks: 1 });
ok(cv, "convert 10");
assert.deepEqual([cv.converted, cv.receivedCents, cv.adminCents, cv.score], [10, 7, 3, r2(6 + p2)]);
assert.equal((await a("/api/me")).points, r2(6 + p2));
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

// $1 gift card: user needs $1.00 of earned cash AND Admin Savings ≥ $1; paid from savings
// a fresh user does the grind
const c = client();
ok(await c("/api/auth/signup", { email: `c${run}@t.co`, password: "secret1" }), "signup c");
assert.equal((await c("/api/wallet/giftcard", {})).status, 409);
let score = (await c("/api/me")).points;
let cashC = 0;
while (cashC < 100) {                            // grind tasks and convert until c has $1.00
  while (score <= 10) score = await perfectTask(c);
  const r = await c("/api/wallet/convert", { blocks: (await c("/api/wallet")).maxBlocks });
  ok(r, "convert");
  score = r.score;
  cashC = (await c("/api/wallet")).cashCents;
  if (cashC < 100) {
    const g = (await c("/api/wallet")).giftCard;
    assert.equal(g.neededCents, 100 - cashC);
    assert.equal(g.canClaim, false);
  }
}
const wc = await c("/api/wallet");
assert.equal(wc.giftCard.neededCents, 0);
const sv1 = await savingsNow();
if (sv1 < 100) {
  assert.equal(wc.giftCard.fundsStatus, "Keep going – funds are being collected");
  assert.equal((await c("/api/wallet/giftcard", {})).status, 409, "needs savings ≥ $1");
  // other users' conversions fill the fund
  const d = client();
  ok(await d("/api/auth/signup", { email: `d${run}@t.co`, password: "secret1" }), "signup d");
  let sd = 0;
  while ((await savingsNow()) < 100) {
    while (sd <= 10) sd = await perfectTask(d);
    const r = await d("/api/wallet/convert", { blocks: (await d("/api/wallet")).maxBlocks });
    ok(r, "convert d");
    sd = r.score;
  }
}
assert.equal((await c("/api/wallet")).giftCard.fundsStatus, "Available");
const before = await savingsNow();
const scoreBefore = (await c("/api/me")).points;
const cashBefore = (await c("/api/wallet")).cashCents;
const gc = await c("/api/wallet/giftcard", {});
ok(gc, "claim gift card");
assert.equal(await savingsNow(), before - 100, "gift card paid from Admin Savings");
assert.equal((await c("/api/me")).points, scoreBefore, "score unchanged");
const wAfter = await c("/api/wallet");
assert.equal(wAfter.cashCents, cashBefore, "cash unchanged");
assert.equal(wAfter.giftCard.neededCents, Math.max(0, 200 - cashBefore), "next card needs the next $1.00");
if (cashBefore < 200) assert.equal((await c("/api/wallet/giftcard", {})).status, 409, "one card per $1.00 earned");
const cards = (await admin("/api/admin/giftcards")).giftCards;
assert.equal(cards[0].status, "pending");
assert.equal((await admin(`/api/admin/giftcards/${cards[0].id}`, { status: "sent" }, "PATCH")).status, 400, "code required");
ok(await admin(`/api/admin/giftcards/${cards[0].id}`, { status: "sent", code: "GC-123" }, "PATCH"), "mark sent");
assert.equal((await c("/api/wallet")).giftCards[0].code, "GC-123");
console.log(`  cashout checks passed (promo created: ${promoCreated})`);

console.log("E2E OK — all assertions passed");
