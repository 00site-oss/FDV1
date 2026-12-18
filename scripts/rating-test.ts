import { computeRating, starsFor, rankFor, payoutFor } from "../lib/rating";
import assert from "node:assert/strict";
const r = computeRating({ acceptancePct: 26, completionPct: 96, onTimePct: 100, qualityPct: 100, customerStars: 5, orders30: 66 });
console.log(r.factors.map((f) => `${f.label}: ${f.value} → ${f.points}/${f.max} ${f.level}`).join("\n"), "\noverall", r.overall);
assert.deepEqual(r.factors.map((f) => f.points), [11, 7, 30, 10, 10, 1]);
assert.deepEqual(r.factors.map((f) => f.level), ["Low", "Moderate", "Very high", "Very high", "Very high", "Moderate"]);
assert.equal(r.overall, 69);
assert.equal(r.tierReached, 1);
assert.equal(starsFor(4, 5), 4);
assert.equal(starsFor(3, 5), 3);
// ranks & pay (base 2.50)
const pay = (overall: number, bonus = 0) => payoutFor(2.5, rankFor(overall).multiplier, bonus);
assert.equal(rankFor(0).name, "Bronze");
assert.equal(rankFor(54).name, "Bronze");
assert.equal(rankFor(55).name, "Silver");
assert.equal(rankFor(74).name, "Silver");
assert.equal(rankFor(75).name, "Gold");
assert.equal(rankFor(85).name, "Platinum");
assert.equal(pay(10), 2.5);
assert.equal(pay(60), 3.13); // 2.50 × 1.25 = 3.125
assert.equal(pay(80), 6.25); // × 2.5
assert.equal(pay(90), 12.5); // × 5
assert.equal(pay(90, 5), 17.5); // bonus is fixed, not multiplied
console.log("rating tests OK");
