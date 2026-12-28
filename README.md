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
4. Sign in with `ADMIN_EMAIL` / `ADMIN_PASSWORD` → you land on `/admin.cgi`.

Local dev: copy `.env.example` to `.env.local`, then `npm install && npm run dev`.

## Rules

| Rule | Value |
|---|---|
| Point value | 1,000 points = $1.00 |
| Cash out | needs a balance of at least **1,000 points**; each cash-out option can ask for more |
| Chat | Silver rank or higher (`CHAT_TIER` in `lib/rank.ts`); moderators always can |
| Reversals | when a network reverses/charges back an offer, its points are taken back |

Change the numbers in `lib/rewards.ts`.

## Offerwalls

Each network is **On**, **Disabled** (stays on the Earn page with a faded logo and can't be opened; offers members
already finished are still paid if it was on) or **Hidden**.

A network can also be opened from a certain rank only (`min_tier`): members below it see the card with "From Gold rank".
Offers they already finished are still paid. Keep at least one open to everyone, or new members can't earn a rank.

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
its own minimum. Until one exists, users see that there are none.
A request takes the points right away; **Admin → Cash-outs**: send the payment yourself and mark it paid, or
reject it (the points go back to the user).

**Instant gift cards** (option type "Instant gift card"): the admin sets the currency, the price in points per unit and
the countries (flags; members from elsewhere don't see the option and can't redeem it, based on the country on their account), then loads claim codes with their amount under **Claim codes**. Members pick one of the amounts in
stock; redeeming takes the points, hands over the oldest free code of that amount and locks it, all in one transaction
(`lib/giftcards.ts`). Too few points or no code left shows "Declined" and takes nothing. The codes stay in the Profile.

## Admin

`/admin.cgi` has a side menu (a drop-down on phones): **Members** (Cash-outs, Support, Users, Ranks), **Earnings** (Offerwalls,
Conversions, Postback log) and **Set-up** (Sign-up quiz, Payout options, Bonus codes, Authenticity, Game). Each section is a file in
`components/admin`; shared buttons, switches and lists are in `components/admin/ui.tsx`. The open section is in the
address (`/admin.cgi#users`). Admins can also delete chat messages by pressing the name in the chat.

## Automatic LTC cash-outs (not in use)

`lib/cryptopay.ts` holds the limits, the claim-before-sending rule and the address check. It was written for Plisio, which
went offline in November 2026, so it can't be switched on and has no admin section until another sender replaces Plisio.

## Sign-up quiz

New visitors pass a quiz before their account is created (`lib/quiz.ts`, `app/api/auth/signup`, window in
`components/SignupQuiz.tsx`). **Admin → Sign-up quiz** sets it on or off, the questions, the passing score, the welcome
points and the waiting time after failing. A failed quiz locks the device and the email address; three failed ones lock
the connection. The admin can unlock someone. Right answers are only checked on the server.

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

`components/Shell.tsx` is the frame around every page. Members see: header with menu, avatar,
log out and balance, the LIVE activity line, the page, and a footer with the cash-out options. On phones the menu is fixed to the bottom. Chat and support open on the right side of every page: hover the Chat tab on computers, press Chat in the bottom menu on phones.

- **Member card**: pressing an avatar or name in chat opens rank and stats (`components/chat/MemberCard.tsx`, `app/api/members/[id]`), with
  Reply, Delete and Mute where allowed. Members can hide it with **Hide my profile** in their Profile, which also shortens their name in LIVE.
- **Chat**: the FlyDollar emoji (`public/emoji-fly.svg`) unlocks at 1,000 points from surveys and offers. Change it in
  `lib/chatEmoji.ts`.
- **Support**: members write from the Support side of the chat panel (also when chat is locked or they are
  suspended). Answer in **Admin → Support**; members get a notification. Both sides
  can send pictures and PDFs (up to 4 MB, 10 a day per member; photos are made smaller first, kept in `support_files`) and see
  when the other one is typing. Limits: `lib/supportLimits.ts`, `lib/support.ts`.
- **Notifications** (bell): points from partners, chargebacks, admin adjustments, handled cash-outs and
  support replies. Built from the existing tables in `app/api/notifications/route.ts`.
- **Rank** (Profile): up to 100 points, 1 point per 1%. Credited rate 50 (+1 per credited offer, starts at 0%), Completion rate 30
  (starts full at 100%, -1 when they press Back to Earn or the browser's back button
  before being credited, +1 back per offer credited while they still have that offerwall open), Quality rate 20 (starts full at 100%,
  -1 per chargeback). A new member has 50, so starts without a rank and needs 5 credited offers for Silver. The Missing rate is taken off the total:
  1% and 1 point per whole day (US Pacific) without a credited offer since the member joined. Silver 55, Gold 75, Platinum 85
  (`lib/rank.ts`). Members see a warning on every page from a Completion rate of 95% down. Below 90% they show under
  **Admin → Users → To review**, where the admin can suspend the account or reset the rate; nothing is suspended automatically.
  Benefits are set in **Admin → Ranks**: extra % on credited offers (its own line in the points history, taken back with
  a chargeback, doesn't count as earned), free Sunday points, and who can redeem bonus codes or sees them early (`lib/rankPerks.ts`).
- **LIVE line**: members see who earned and who was paid. Chargebacks and pending cash-outs are shown only to the
  member they belong to (the admin sees all chargebacks). Members without a name appear as "Member 12", and visitors see no names at all.
  The rules are in `app/api/logs/route.ts`.

## Tests

`BASE=http://localhost:3000 node scripts/e2e.mjs` (admin from `ADMIN_EMAIL` / `ADMIN_PASSWORD`).

## Addresses

Every page's address ends in `.cgi` (`/index.cgi`, `/home.cgi`, `/wallet.cgi`, `/earn/timewall.cgi`), like older websites. It is only
the address: `next.config.mjs` maps them to the normal pages and sends the plain addresses there. Link to pages with `.cgi`,
and add a new page to `PAGES` in that file. `/api/…` has no `.cgi`, so postback links given to partners stay the same.

## Authenticity

`/authenticity.cgi` (`components/Authenticity.tsx`) shows the certificate with the number (CFN#) entered in Admin → Authenticity, a
check for addresses and numbers, and how to spot a copy. While the number is shown, `components/CfnTag.tsx` puts a tag in the footer.
Its link always goes to the real site, which then names the site it was pressed on. The real address is in `lib/site.ts`
(`NEXT_PUBLIC_SITE_URL`): set that before moving to a new domain.

Copying is made hard in three places: `middleware.ts` answers website copying programs with an error (pages only, never `/api`),
the script in `lib/copyError.ts` at the top of every page replaces a saved copy or a copy on another address with an error, and
`components/CopyGuard.tsx` shows an error window when a visitor tries to save a page, open its code or copy a lot of it. To add a
program, extend `COPIERS`. A production build opens only on the real address: for a local one, build with `LOCAL_TEST=1`.

## Virtual Game Card and local currency

While it is on (Admin → Game cards), members need their Virtual Game Card (VGC) to cash out: number, EXP date and PIN. The rules are in
`lib/vgc.ts`. Points stay the only balance; fees are `points_ledger` rows of kind `card`. Members activate the card themselves (fee by
rank), it renews on Fridays (US Pacific), and an unpaid renewal is taken once, makes the balance negative and stops the card until the
balance is back at zero. There is no cron job: renewals that are due are taken when the member visits, and for everyone else along with
the LIVE line (`renewDue`, at most every 5 minutes). PINs are encrypted with `SESSION_SECRET` (`lib/lock.ts`); if that changes, a member
gets a new PIN the next time they press Show details.

Balances are shown in the currency of the member's country. Rates come from open.er-api.com once a day (`lib/fx.ts`, table `fx_rates`; the
credit link on the Cash out page is required). Without rates, dollars are shown. `FX_URL` replaces the address in tests.

## Look

Every page uses the same frame, `components/Shell.tsx`: near-black with red, teal, blue and violet light behind it
(`.fd-backdrop` in `app/globals.css`) and see-through glass cards on top. The surfaces are the `.fd-…` classes in that file:
`.fd-glass` cards (add `.fd-blue`, `.fd-teal`, `.fd-violet` or `.fd-gold` for a lit edge), `.fd-press` when it can be pressed,
`.fd-on` selected, `.fd-pop` windows, `.fd-field` text boxes, `.fd-btn` and `.fd-btn-line` buttons, `.fd-money` amounts and
`.fd-mark` the logo mark on red glass. Colours are named in `tailwind.config.ts`, icons are in `components/NavIcon.tsx`. Headings
use Montserrat and text uses Open Sans (`app/fonts`, loaded in `app/layout.tsx`). The link preview is `app/opengraph-image.jpg`
(same file as `app/twitter-image.jpg`).

The homepage is `components/Landing.tsx`. The logo mark on its own (homepage, log in, 404) is `public/mark.svg`.
The logo comes from `public/logo.png` (transparent PNG). Replace that file to change it.
