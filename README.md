# FlyDollar

Task platform: users sign up (+1 bonus point), see task cards, wait for the admin to
start a task, **Accept / Decline** the offer, then follow a guided browse-and-find flow
and earn points.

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
- **Pay per task** = base pay + every active **bonus event** (Admin → Bonuses), rounded to 2 decimals.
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
