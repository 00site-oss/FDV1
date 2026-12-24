# FlyDollar

Rewards site: users sign up, earn points by taking surveys and completing offers on offerwalls
(TimeWall and CPX Research to start, more can be added from the admin panel), chat with other members,
and cash out. **1,000 points = $1.**

## Setup (Neon + Vercel)

1. Create a project at [neon.tech](https://neon.tech) and copy the **pooled** connection string
   (Dashboard → Connect → "Pooled connection"; it contains `-pooler` and ends in `?sslmode=require`).
2. In Vercel → Project → Settings → Environment Variables add
   `DATABASE_URL`, `SESSION_SECRET`, `ADMIN_EMAIL`, `ADMIN_PASSWORD` (see `.env.example`).
3. Redeploy. All tables are created automatically on the first request and the admin account is created.
4. Sign in with `ADMIN_EMAIL` / `ADMIN_PASSWORD` → you land on `/admin`.

Local dev: copy `.env.example` to `.env.local`, then `npm install && npm run dev`.

## Rules

| Rule | Value |
|---|---|
| Point value | 1,000 points = $1.00 |
| Cash out | needs a balance of at least **1,000 points**; each cash-out option can ask for more |
| Chat | unlocks after **500 points earned** from surveys and offers (reversed offers don't count) |
| Reversals | when a network reverses/charges back an offer, its points are taken back |

Change the numbers in `lib/rewards.ts`.

## Offerwalls

Each network is a row of settings (Admin → Offerwalls → Settings), so new networks can be added without code:

- **Wall link** users open, with `{user_id}`, `{app_id}`, `{username}`, `{email}` and an optional signed `{sig}`.
- **Postback**: which parameters carry the user id, transaction id, points, revenue and status; which status
  values mean "reversed"; and how the postback is signed (md5 / sha1 / sha256 / HMAC over a template such as
  `{trans_id}-{secret}`). An optional allowed-IP list adds another check.
- Postback address: `https://YOUR-DOMAIN/api/postback/<id>` (GET or POST). Each transaction is credited once;
  repeats answer `DUP`. Every request is listed in **Admin → Postback log**.

### TimeWall (ready-made settings, id `timewall`)

1. In TimeWall's site-owner dashboard add your site and set the currency to **1,000 points per $1**.
2. Paste the postback URL shown in Admin → Offerwalls → TimeWall → Settings.
3. Copy your site's **oid** into "App / placement id" and the **secret key** into "Secret key", then switch it on.

Signature check: `sha256(userID + revenue + secret)`; `type=chargeback` or a negative amount is a reversal.
Because that signature covers the revenue but not the points, the TimeWall settings also refuse any postback
paying more than revenue × 1,000 points ("Points-per-$ check" — change it if you use a different rate).
Because that signature covers the revenue but not the points, the TimeWall settings also refuse any postback
paying more than revenue × 1,000 points ("Points-per-$ check" — change it if you use a different rate).
TimeWall doesn't publish public API docs, so if your dashboard shows a different format, change the
postback settings to match and use the Postback log to confirm.

### CPX Research (ready-made settings, id `cpx`)

1. In the CPX publisher dashboard set your currency to **1,000 points per $1**.
2. Postback Settings tab: paste the postback URL shown in Admin → Offerwalls → CPX Research → Settings.
3. Copy your **app_id** and **secure hash** into the settings, then switch it on.

The wall link is signed with `md5(user_id-securehash)`; postbacks are checked with `md5(trans_id-securehash)`;
`status=2` is a reversal.

### Adding another network

Admin → Offerwalls → **Add offerwall**, then fill in its settings from the network's integration page
(link format, postback parameter names, signature) and switch it on. A wall without a signature or IP list is
flagged, because anyone who learns its postback address could add points.

## Cash out

Admin → **Payout options**: add the ways users can be paid (e.g. PayPal → asks for "PayPal email"), each with
its own minimum (never below 1,000 points). Until one exists, users see "Cash-out options are coming soon".
A request takes the points right away; **Admin → Cash-outs**: send the payment yourself and mark it paid, or
reject it (the points go back to the user).

## Admin

`/admin` has a side menu (a drop-down on phones): **Members** (Cash-outs, Support, Users), **Earnings** (Offerwalls,
Conversions, Postback log) and **Set-up** (Payout options, Bonus codes, Game). Each section is a file in
`components/admin`; shared buttons, switches and lists are in `components/admin/ui.tsx`. The open section is in the
address (`/admin#users`). Admins can also delete chat messages from the Chat page.

## Automatic account checks

`lib/guard.ts` runs at every sign-up and login. A VPN, proxy or Tor suspends the account. If another member already uses
the same home connection, the newer account is suspended. On connections strangers can share (mobile data, offices,
Apple Private Relay, unknown) it is only flagged. Everything shows in **Admin → Users**; reopening an account also turns
its checks off. The IP lookup is proxycheck.io (1,000 a day free with a key): add the key in Admin → Users. If the
service is down, nobody is suspended. Members can be deleted there too (personal data goes, payment records stay).

## Terms and privacy

`/terms` and `/privacy` (text in `app/terms/page.tsx` and `app/privacy/page.tsx`), linked at the bottom of every member
and guest page and under the sign-up button. They describe what the site really does, so update the text and its
date when you change what is stored, shared or allowed.

## Signed-in pages

`components/Shell.tsx` is the frame around every page. Members see: top bar, page, chat/support panel,
activity log and cash-out options. On phones the menu is fixed to the bottom and chat has its own page.

- **Chat**: the FlyDollar emoji (`public/emoji-fly.svg`) unlocks at 1,000 points from surveys and offers. Change it in
  `lib/chatEmoji.ts`.
- **Earnings and withdrawals** (`components/EarningsProgress.tsx`, on Earn and Cash out): balance and the next cash-out
  options, points per day (surveys, offers, bonus codes and game wins), and the steps of the latest cash-out.
- **Points history** (`components/History.tsx`): filters, search and "Show more" on Cash out; the latest few on Profile and in the
  bell. Pressing a bar in the earnings chart lists that day.
- **Moderation in chat**: removed messages leave a short notice. Staff see who muted or promoted whom between the messages, and
  the member concerned gets a notification without the moderator's name.
- **Chat replies and reactions**: tap a message. The reactions are listed in `lib/chatReactions.ts`.
- **Support**: members write from the Support side of the chat panel (also when chat is locked or they are
  suspended). Answer in **Admin → Support**; members get a notification.
- **Notifications** (bell): points from partners, chargebacks, admin adjustments, handled cash-outs and
  support replies. Built from the existing tables in `app/api/notifications/route.ts`.
- **Logs**: everyone sees who earned and who was paid. Chargebacks and pending cash-outs are shown only to the
  member they belong to (the admin sees all chargebacks). Members without a name appear as "Member 12".
  The rules are in `app/api/logs/route.ts`.

## Tests

`BASE=http://localhost:3000 node scripts/e2e.mjs` (admin from `ADMIN_EMAIL` / `ADMIN_PASSWORD`).

## Look

Every page uses the same frame, `components/Shell.tsx`. Colours are named in `tailwind.config.ts`; buttons, the page
look (`.fd-app`) and game squares are in `app/globals.css`. Headings use Montserrat and text uses Open Sans (`app/fonts`,
loaded in `app/layout.tsx`). The teal picture
`public/lowpoly.svg` fills the whole screen and every panel is a see-through shade of it, so change a panel's `rgba` in
`tailwind.config.ts` to make it lighter or darker. The link preview is `app/opengraph-image.jpg`
(same file as `app/twitter-image.jpg`).

The homepage is `components/Landing.tsx`. The logo mark on its own (homepage, log in, 404) is `public/mark.svg`.
The logo comes from `public/logo.png` (transparent PNG). Replace that file to change it.
