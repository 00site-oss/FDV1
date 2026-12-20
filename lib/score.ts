/**
 * Overall Score & Cashout rules (pure functions, safe to import in the browser).
 *
 * Overall Score = (CorrectCount − ErrorCount)
 *               + (Acceptance × Sum of Correct Percentages)
 *               + (Sum of Error Percentages)
 *               − points already spent (conversions, gift cards)
 *
 * Percentages are decimals (80% = 0.80). Money is handled in whole cents.
 */

export const PASS_MARK = 0.8; // Correct = score ≥ 80%, Error = score < 80%
export const ACCEPTANCE_BONUS = 5; // Acceptance multiplier, awarded once per user
export const BLOCK = 10; // conversion block size (Overall Score points)
export const MIN_TO_CONVERT = 10;
export const BLOCK_VALUE_CENTS = 10; // 10 points = $0.10 in total
export const USER_CENTS_PER_BLOCK = 7; // 70% to the user
export const ADMIN_CENTS_PER_BLOCK = 3; // 30% to Admin Savings
export const GIFT_CARD_CENTS = 100;

// How a write & draw task becomes a percentage:
// how closely the text and drawing match the admin's hidden answer (see lib/drawing.ts),
// minus 10% if submitted after the deadline. Leaving or running out of time = 0%.
export const LATE_PENALTY = 0.1;

export const round2 = (n: number) => Math.round((n + Number.EPSILON) * 100) / 100;

/** similarity: 0–1 match with the admin's answer. */
export function taskPct(similarity: number, onTime: boolean): number {
  return round2(Math.max(0, Math.min(1, similarity) - (onTime ? 0 : LATE_PENALTY)));
}

export const isCorrect = (pct: number) => pct >= PASS_MARK;

export type ScoreParts = {
  correctCount: number;
  errorCount: number;
  sumCorrectPct: number;
  sumErrorPct: number;
  acceptance: number; // 5 or 0
};

/** The formula from the rules document, before anything is spent. */
export function formulaScore(p: ScoreParts): number {
  return round2(p.correctCount - p.errorCount + p.acceptance * p.sumCorrectPct + p.sumErrorPct);
}

/** How many 10-point blocks can be converted right now. The score may never end at 0 or below. */
export function maxBlocks(score: number): number {
  if (score < MIN_TO_CONVERT) return 0;
  let n = Math.floor(score / BLOCK);
  if (round2(score - n * BLOCK) <= 0) n -= 1;
  return Math.max(0, n);
}

export function conversionFor(blocks: number) {
  return {
    points: blocks * BLOCK,
    userCents: blocks * USER_CENTS_PER_BLOCK,
    adminCents: blocks * ADMIN_CENTS_PER_BLOCK,
  };
}

/**
 * $1 gift card progress, in USD. Every $1.00 of cash a user earns (conversions, giveaways, promocode)
 * unlocks one $1 gift card, paid from Admin Savings. Claiming doesn't reduce the user's score or cash.
 * towardCents = cash earned − $1 for every gift card already claimed.
 */
export function giftCardProgress(towardCents: number, savingsCents: number) {
  const have = Math.max(0, towardCents);
  const neededCents = Math.max(0, GIFT_CARD_CENTS - have);
  const fundsAvailable = savingsCents >= GIFT_CARD_CENTS;
  const blocks = Math.ceil(neededCents / USER_CENTS_PER_BLOCK);
  return {
    targetCents: GIFT_CARD_CENTS,
    haveCents: Math.min(have, GIFT_CARD_CENTS),
    neededCents,
    pointsToConvert: blocks * BLOCK, // about how many more points to convert to get there
    pct: Math.min(100, (have / GIFT_CARD_CENTS) * 100),
    fundsAvailable,
    fundsStatus: fundsAvailable ? "Available" : "Keep going – funds are being collected",
    canClaim: fundsAvailable && neededCents === 0,
  };
}

export const money = (cents: number) => `$${(cents / 100).toFixed(2)}`;
