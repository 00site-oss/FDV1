# FlyDollar

Task platform: users sign up and see task cards. A task is open to every user as soon as the admin adds
it and closes after **1 hour**; users press **Start** and write text and/or draw an answer. Each task is scored as a
percentage that builds the user's **Overall Score**, which can be cashed out (see below).

## Setup (Neon + Vercel)

1. Create a Neon project, copy the **pooled** connection string.
2. In Vercel → Project → Settings → Environment Variables add:
   `DATABASE_URL`, `SESSION_SECRET`, `ADMIN_EMAIL`, `ADMIN_PASSWORD` (see `.env.example`).
3. Redeploy. Tables are created automatically on first request and the admin account is seeded.
4. Sign in with `ADMIN_EMAIL` / `ADMIN_PASSWORD` → you land on `/admin`.

Local dev: copy `.env.example` to `.env.local`, then `npm install && npm run dev`.

## How it works

- **Admin → Tasks → New task** opens the task to every user right away for 1 hour (no "initiate" step).
  Each user can take a task once. After starting they have the task's own time limit to finish.
- Leaving a started task or running out of time counts as an Error at 0%.
- **Account Score** starts at 100 and follows a daily rule (Pacific time). Every finished day on which at
  least one task was posted is checked: a user who didn't open the app that day, or who opened it but got
  fewer than 2 tasks Correct (80%+), loses 10. Other tasks that day may be skipped. Today is only checked
  once it ends. 10 bad days (Account Score 0) suspend the account; the user sends an appeal from Home/Profile
  and **Admin → Appeals → Approve** lifts the suspension and restarts the score at 100.
  A user's signup day, and days before this rule went live, are not checked. Archiving a task before it
  closes removes it from that day's check. Post at least 2 tasks on any day you post.

Tests: `BASE=http://localhost:3000 node scripts/e2e.mjs` and, for missed tasks (needs database access),
`BASE=… DATABASE_URL=… node scripts/daily-test.mjs`.

### Write & draw tasks

The admin creates a task with **instructions** (shown to users) and a **hidden answer**: answer text
(up to 2000 characters), an answer drawing, or both. After accepting, the user sees a text box for
paragraphs and/or a drawing box (mouse, pen or finger, with Undo and Clear) for the parts the admin set,
and submits **once**. The answer is never sent to the browser.

Scoring (`lib/drawing.ts`):

- **Text match** = 1 − edit distance ÷ length of the longer text, ignoring capital letters and extra spaces.
- **Drawing match** = how much of the user's lines lie near the answer's lines and how much of the answer
  is covered, after fitting both drawings to their own size — so position and size in the box don't matter,
  only the shape. Averaged over three tolerance levels.
- **Task %** = average of the parts the admin set, −10% if late. 80% or more = Correct.

Admin → Activity → **View** shows the user's text and drawing next to the correct answer.

Browse-and-find tasks were retired: they no longer appear, open offers on them were closed without
counting, and their completed results still count toward Overall Score.

## Overall Score & Cashout system

All rules live in `lib/score.ts` (pure, shared by server and UI) and `lib/economy.ts` (database).

**Task percentage:** match with the admin's answer (see above), −10% if submitted late. Leaving or
timing out = 0%. **Correct** = 80% or more, **Error** = below 80%.

**Overall Score** (the user's main balance, no fixed points):

```
(CorrectCount − ErrorCount) + (Acceptance × Sum of Correct %) + (Sum of Error %) − points used
```

Acceptance = 5, awarded once, the first time the user accepts a task (0 before that).

| Rule | Value |
|---|---|
| Minimum score to convert | 10 (the score can never be left at 0) |
| Conversion block | 10 Overall Score |
| User receives per block | $0.07 |
| Admin Savings per block | $0.03 |
| $1 Gift Card | user has earned $1.00 of cash toward it (≈150 points converted) **and** Admin Savings ≥ $1; paid from savings, the user keeps their score and cash; each $1.00 earned unlocks one card |
| Admin can fund savings manually | No (there is no endpoint for it) |
| One-time promocode | Yes, created once; amount × uses is reserved from savings |
| Giveaways | Admin creates time-limited "reach score X" challenges; reward × winners reserved from savings, unclaimed money returns when it ends |

- **Wallet** page (`/wallet`): Overall Score (main balance), lifetime earnings (never goes down), $1 gift-card progress bar in USD ("You need $X more cash —
  convert about N more points") and funds status ("Available" / "Keep going – funds are being collected"), conversion,
  giveaways, promocode and the score breakdown.
- **Admin → Savings**: balance and where it went, the one-time promocode, giveaways.
- **Admin → Gift cards**: mark a request as sent (with the card code) or reject it (returns the $1 to
  savings and gives the user the claim back).

## Homepage picture

The homepage shows a drawn illustration. To use a photo instead, add one you have the rights to use as
`public/hero.jpg` (about 880×600); it replaces the illustration automatically.
