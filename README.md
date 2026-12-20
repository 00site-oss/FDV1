# FlyDollar

Task platform: users sign up, see task cards, wait for the admin to start a task,
**Accept / Decline** the offer, then follow a guided browse-and-find flow. Each task is scored as a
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
- Leaving a task, running out of time or using up 5 wrong submissions counts as not completed.
  Completion below 90% (with at least 5 accepted tasks) suspends the account until an admin approves an appeal.

### What the user does after accepting

Three checkpoints tick off automatically (the server verifies each one, in order):

1. **Search** – the user types the required phrase into the in-app search box.
2. **Open** – they click the result and the website opens *inside the app*.
3. **Copy** – they browse to the right page and copy its address (address bar or **Copy URL** button).
   It only ticks if it is the page the admin set.

Then two text boxes, **each limited to 100 characters**: the copied URL, and the thing they were asked to find.
Submit is checked on the server (URL and answer are never sent to the browser; comparison ignores
`http`/`https`, `www`, `#hash`, trailing slash, capitalisation and extra spaces).

### Admin task fields

| Field | Meaning |
|---|---|
| Search phrase | Words the user must type into the search box |
| Website to open | The search result opens this (defaults to the URL below) |
| URL to copy | Exact page the user must copy (max 100 chars, same website) |
| What to find / answer | Label above the answer box and the correct answer (max 100 chars) |

### The in-app browser

Real google.com and most websites refuse to be embedded in other sites, so the search step is a
search box built into the app, and websites are loaded through `/api/browse`, a locked-down proxy:
only the website the task is about, public internet addresses only (checked on every redirect),
HTML pages only, and pages are served in a sandbox so they cannot read this site's cookies.
Pages that rely heavily on their own JavaScript/API calls may not work inside the sandbox.

Local dev: copy `.env.example` to `.env.local`, then `npm install && npm run dev`.
API test: `BASE=http://localhost:3000 node scripts/e2e.mjs` (needs a running server and database).

## Overall Score & Cashout system

All rules live in `lib/score.ts` (pure, shared by server and UI) and `lib/economy.ts` (database).

**Task percentage:** 100% − 10% per wrong submission − 10% if submitted late. Leaving, timing out or
using all 5 tries = 0%. **Correct** = 80% or more, **Error** = below 80%.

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
