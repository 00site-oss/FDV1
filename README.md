# FlyDollar

Task platform: users sign up, see task cards, wait for the admin to start a task,
**Accept / Decline** the offer, then write text and/or draw an answer. Each task is scored as a
percentage that builds the user's **Overall Score**, which can be cashed out (see below).

## Setup (Neon + Vercel)

1. Create a Neon project, copy the **pooled** connection string.
2. In Vercel → Project → Settings → Environment Variables add:
   `DATABASE_URL`, `SESSION_SECRET`, `ADMIN_EMAIL`, `ADMIN_PASSWORD` (see `.env.example`).
3. Redeploy. Tables are created automatically on first request and the admin account is seeded.
4. Sign in with `ADMIN_EMAIL` / `ADMIN_PASSWORD` → you land on `/admin`.

Local dev: copy `.env.example` to `.env.local`, then `npm install && npm run dev`.

## How it works

- **Admin → Tasks → New task** defines the steps (below). **Initiate task** sends an
  Accept/Decline offer to every user. Until then users only see "Waiting for the task to start".
- Leaving a task or running out of time counts as not completed (0%).
  Completion below 90% (with at least 5 accepted tasks) suspends the account until an admin approves an appeal.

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
| $1 Gift Card | score above 150 **and** Admin Savings ≥ $1 (uses 150 points, paid from savings) |
| Admin can fund savings manually | No (there is no endpoint for it) |
| One-time promocode | Yes, created once; amount × uses is reserved from savings |
| Giveaways | Admin creates time-limited "reach score X" challenges; reward × winners reserved from savings, unclaimed money returns when it ends |

- **Wallet** page (`/wallet`): score, cash earned, $1 gift-card progress bar with "You need X more
  points" and funds status ("Available" / "Keep going – funds are being collected"), conversion,
  giveaways, promocode and the score breakdown.
- **Admin → Savings**: balance and where it went, the one-time promocode, giveaways.
- **Admin → Gift cards**: mark a request as sent (with the card code) or reject it (refunds the
  user's points and the savings).
