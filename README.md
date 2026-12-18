# FlyDollar

Quiz platform: users sign up (+1 bonus point), see quiz cards, wait for the admin to
start a quiz, **Accept / Decline** the offer, take it, and get an automatic star rating.
Their profile shows an **overall rating** built from six factors.

## Setup (Neon + Vercel)

1. Create a Neon project, copy the **pooled** connection string.
2. In Vercel → Project → Settings → Environment Variables add:
   `DATABASE_URL`, `SESSION_SECRET`, `ADMIN_EMAIL`, `ADMIN_PASSWORD` (see `.env.example`).
3. Redeploy. Tables are created automatically on first request and the admin account is seeded.
4. Sign in with `ADMIN_EMAIL` / `ADMIN_PASSWORD` → you land on `/admin`.

Local dev: copy `.env.example` to `.env.local`, then `npm install && npm run dev`.

## How it works

- **Admin → Quizzes → Initiate quiz** sends an Accept/Decline offer to every user.
  Until then users only see "Waiting for the quiz to start".
- **Customer rating** is automatic: `correct ÷ total × 5` (4 of 5 correct = 4 stars),
  averaged over the user's last 100 completed quizzes.
- **Overall rating (0–100)** = sum of factor points. Tuning lives in `lib/rating.ts`.

| Factor | Max | Based on |
|---|---|---|
| Acceptance rate | 30 | accepted ÷ (accepted + declined), last 100 offers |
| On-time rate | 30 | completed within the time limit, last 100 completed |
| Completion rate | 15 | completed ÷ accepted (leaving/timeout = not completed), last 100 |
| Quality rate | 10 | completed quizzes not flagged by an admin, last 100 |
| Customer rating | 10 | average stars, last 100 completed |
| Last 30-day quizzes | 5 | quizzes accepted in the last 30 days |

Gauge milestones: 55 · 75 · 85.

## Pay, ranks and bonuses

Pay per quiz = **base pay × rank multiplier + active bonus events** (rounded to 2 decimals).
Base pay defaults to **2.50 pts** and can be set per quiz when creating it.

| Rank | Overall rating | Multiplier |
|---|---|---|
| Bronze | 0–54 | ×1 |
| Silver | 55+ | ×1.25 |
| Gold | 75+ | ×2.5 |
| Platinum | 85+ | ×5 |

The rank used is the one the user holds when they submit. **Admin → Bonuses** creates a
bonus event (e.g. "Weekend boost", +5): a fixed amount added to every quiz paid while it is on,
not multiplied by rank. Ranks and multipliers live in `lib/rating.ts` (`RANKS`).

## Tests

- `npx tsx scripts/rating-test.ts` — rating math (reproduces the reference example: 69).
- `BASE=http://localhost:3000 node scripts/e2e.mjs` — full API flow against a running server + database.
