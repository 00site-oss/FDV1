import { Pool, type QueryResultRow } from "pg";
import bcrypt from "bcryptjs";

declare global {
  // eslint-disable-next-line no-var
  var __pgPool: Pool | undefined;
  // eslint-disable-next-line no-var
  var __schemaReady: Promise<void> | undefined;
}

function pool(): Pool {
  if (!global.__pgPool) {
    const url = process.env.DATABASE_URL;
    if (!url) throw new Error("DATABASE_URL is not set");
    const local = /localhost|127\.0\.0\.1/.test(url);
    global.__pgPool = new Pool({
      connectionString: url,
      ssl: local ? false : { rejectUnauthorized: false },
      max: 3,
    });
  }
  return global.__pgPool;
}

const SCHEMA = `
CREATE TABLE IF NOT EXISTS users (
  id            SERIAL PRIMARY KEY,
  email         TEXT NOT NULL UNIQUE,
  name          TEXT,
  password_hash TEXT NOT NULL,
  role          TEXT NOT NULL DEFAULT 'user' CHECK (role IN ('user','admin')),
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE users ADD COLUMN IF NOT EXISTS banned     BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE users ADD COLUMN IF NOT EXISTS chat_muted BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE users ADD COLUMN IF NOT EXISTS country    TEXT NOT NULL DEFAULT '';   -- ISO 3166 two-letter code, lower case
ALTER TABLE users ADD COLUMN IF NOT EXISTS last_seen_at TIMESTAMPTZ;             -- updated while chat is open (online count)
ALTER TABLE users ADD COLUMN IF NOT EXISTS chat_role  TEXT NOT NULL DEFAULT '';   -- 'mod' = chat moderator (set by the owner/admin)
ALTER TABLE users ADD COLUMN IF NOT EXISTS chat_can_delete BOOLEAN NOT NULL DEFAULT false; -- may delete own messages (admin allows)

ALTER TABLE users ADD COLUMN IF NOT EXISTS notif_seen_at TIMESTAMPTZ NOT NULL DEFAULT now(); -- newer events count as unread notifications

-- Automatic checks (lib/guard.ts). flag: '' | 'vpn' | 'household'. banned + flag = suspended by a check;
-- flag alone = waiting for the admin to look at it. trusted = cleared by the admin, checks are skipped.
ALTER TABLE users ADD COLUMN IF NOT EXISTS flag       TEXT NOT NULL DEFAULT '';
ALTER TABLE users ADD COLUMN IF NOT EXISTS flag_note  TEXT NOT NULL DEFAULT '';
ALTER TABLE users ADD COLUMN IF NOT EXISTS flagged_at TIMESTAMPTZ;
ALTER TABLE users ADD COLUMN IF NOT EXISTS trusted    BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE users ADD COLUMN IF NOT EXISTS deleted_at TIMESTAMPTZ; -- personal data removed, only points and payment records stay
CREATE TABLE IF NOT EXISTS user_networks (
  user_id INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  network TEXT NOT NULL,                     -- IPv4 address or IPv6 /64
  last_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, network)
);
CREATE INDEX IF NOT EXISTS user_networks_network_idx ON user_networks(network);
CREATE TABLE IF NOT EXISTS ip_checks (
  network    TEXT PRIMARY KEY,
  vpn        BOOLEAN NOT NULL,
  kind       TEXT NOT NULL DEFAULT '',
  checked_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS guard_settings (
  id INT PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  vpn_key     TEXT NOT NULL DEFAULT '',      -- proxycheck.io API key
  last_status TEXT NOT NULL DEFAULT '',
  last_at     TIMESTAMPTZ
);
INSERT INTO guard_settings (id) VALUES (1) ON CONFLICT (id) DO NOTHING;

-- Quiz before an account is created (lib/quiz.ts). questions NULL = the built-in ones.
CREATE TABLE IF NOT EXISTS quiz_settings (
  id INT PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  enabled    BOOLEAN NOT NULL DEFAULT true,
  pass_pct   INT NOT NULL DEFAULT 70,
  points     INT NOT NULL DEFAULT 100,      -- given once, when the account is created
  wait_hours INT NOT NULL DEFAULT 12,       -- sign-up is locked this long after failing
  questions  JSONB
);
INSERT INTO quiz_settings (id) VALUES (1) ON CONFLICT (id) DO NOTHING;
CREATE TABLE IF NOT EXISTS quiz_attempts (
  id         SERIAL PRIMARY KEY,
  passed     BOOLEAN NOT NULL,
  score      INT NOT NULL,
  total      INT NOT NULL,
  email      TEXT NOT NULL DEFAULT '',      -- failed ones only, removed after 30 days
  device     TEXT NOT NULL DEFAULT '',
  network    TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS quiz_attempts_at_idx ON quiz_attempts(created_at);

-- Every change to a user's points. Balance = SUM(delta).
-- kind: offer (offerwall credit), reversal (chargeback), withdrawal, refund (rejected withdrawal), admin, card (game card fees)
CREATE TABLE IF NOT EXISTS points_ledger (
  id         SERIAL PRIMARY KEY,
  user_id    INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  delta      NUMERIC(14,2) NOT NULL,
  reason     TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE points_ledger ADD COLUMN IF NOT EXISTS kind TEXT NOT NULL DEFAULT 'admin';
CREATE INDEX IF NOT EXISTS points_ledger_user_idx ON points_ledger(user_id);

-- Bonus codes the admin hands out (Earn page → Redeem bonus code). Points go to the balance as
-- kind 'bonus'; they don't count as "earned" for the chat emoji.
CREATE TABLE IF NOT EXISTS bonus_codes (
  id          SERIAL PRIMARY KEY,
  code        TEXT NOT NULL UNIQUE,          -- stored in capitals
  points      INT NOT NULL CHECK (points > 0),
  max_uses    INT NOT NULL DEFAULT 0,        -- 0 = no limit
  expires_at  TIMESTAMPTZ,
  enabled     BOOLEAN NOT NULL DEFAULT true,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS bonus_redemptions (
  id          SERIAL PRIMARY KEY,
  code_id     INT NOT NULL REFERENCES bonus_codes(id) ON DELETE CASCADE,
  user_id     INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  points      INT NOT NULL,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (code_id, user_id)
);
-- What a code gives: 'points' (balance) or 'credits' (FlyDollar Credits for the in-site game).
ALTER TABLE bonus_codes ADD COLUMN IF NOT EXISTS reward TEXT NOT NULL DEFAULT 'points';

-- FlyDollar Credits: a separate balance, only from credit codes, spent 1 per game.
CREATE TABLE IF NOT EXISTS credit_ledger (
  id          SERIAL PRIMARY KEY,
  user_id     INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  delta       INT NOT NULL,
  reason      TEXT NOT NULL DEFAULT '',
  kind        TEXT NOT NULL DEFAULT 'admin',  -- code (redeemed), game (spent), admin
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS credit_ledger_user_idx ON credit_ledger(user_id);

-- In-site game settings (one row) and plays. The result of each play is decided on the server when it starts.
CREATE TABLE IF NOT EXISTS game_settings (
  id          INT PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  win_pct     INT NOT NULL DEFAULT 20 CHECK (win_pct BETWEEN 0 AND 100),
  prizes      JSONB NOT NULL DEFAULT '[]'
);
INSERT INTO game_settings (id, win_pct, prizes) VALUES (1, 20,
  '[{"symbol":"fly","points":1000,"weight":1},{"symbol":"gem","points":500,"weight":2},{"symbol":"gold","points":250,"weight":5},{"symbol":"cash","points":100,"weight":12}]')
ON CONFLICT (id) DO NOTHING;
CREATE TABLE IF NOT EXISTS game_plays (
  id           SERIAL PRIMARY KEY,
  user_id      INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  sequence     JSONB NOT NULL,                  -- the 3 symbols the 3 picks will show, decided at start
  picks        JSONB NOT NULL DEFAULT '[]',     -- [{tile, symbol}]
  status       TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active','won','lost')),
  prize_points INT NOT NULL DEFAULT 0,
  created_at   TIMESTAMPTZ NOT NULL DEFAULT now(),
  finished_at  TIMESTAMPTZ
);
CREATE INDEX IF NOT EXISTS game_plays_user_idx ON game_plays(user_id, id);
CREATE UNIQUE INDEX IF NOT EXISTS game_plays_one_active ON game_plays(user_id) WHERE status = 'active';

-- Wrong-code attempts, to stop users guessing codes.
CREATE TABLE IF NOT EXISTS bonus_attempts (
  id          SERIAL PRIMARY KEY,
  user_id     INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS bonus_attempts_user_idx ON bonus_attempts(user_id, created_at);

-- Offerwalls / survey walls. Every network is described by settings, so the admin can add more
-- without code: how to build the wall link, which postback parameters mean what, and how the
-- postback is signed.
CREATE TABLE IF NOT EXISTS offerwalls (
  id                  SERIAL PRIMARY KEY,
  slug                TEXT NOT NULL UNIQUE,      -- postback URL: /api/postback/<slug>
  name                TEXT NOT NULL,
  category            TEXT NOT NULL DEFAULT 'offers' CHECK (category IN ('offers','surveys')),
  description         TEXT NOT NULL DEFAULT '',
  enabled             BOOLEAN NOT NULL DEFAULT false,
  sort                INT NOT NULL DEFAULT 0,
  app_id              TEXT NOT NULL DEFAULT '',  -- placement / app id from the network
  secret              TEXT NOT NULL DEFAULT '',  -- postback secret / secure hash key
  iframe_url          TEXT NOT NULL DEFAULT '',  -- with {user_id} {app_id} {username} {email} {sig}
  iframe_sig_algo     TEXT NOT NULL DEFAULT 'none',
  iframe_sig_template TEXT NOT NULL DEFAULT '',  -- e.g. {user_id}-{secret}
  p_user              TEXT NOT NULL DEFAULT 'user_id',
  p_txn               TEXT NOT NULL DEFAULT 'trans_id',
  p_amount            TEXT NOT NULL DEFAULT 'amount',
  p_usd               TEXT NOT NULL DEFAULT '',
  p_status            TEXT NOT NULL DEFAULT '',
  p_offer             TEXT NOT NULL DEFAULT '',
  reversal_values     TEXT NOT NULL DEFAULT '',  -- comma separated status values meaning "reversed"
  hash_param          TEXT NOT NULL DEFAULT '',
  hash_algo           TEXT NOT NULL DEFAULT 'none',
  hash_template       TEXT NOT NULL DEFAULT '',  -- e.g. {trans_id}-{secret}
  allowed_ips         TEXT NOT NULL DEFAULT '',  -- optional, comma separated
  multiplier          NUMERIC(10,4) NOT NULL DEFAULT 1,
  max_points_per_usd  NUMERIC(12,2) NOT NULL DEFAULT 0, -- safety cap vs. signed revenue (0 = off)
  ok_response         TEXT NOT NULL DEFAULT 'OK',
  postback_query      TEXT NOT NULL DEFAULT '',  -- what to paste after the URL in the network dashboard
  logo                TEXT NOT NULL DEFAULT '',  -- https image link (or /path on this site) shown on the Earn card
  is_new              BOOLEAN NOT NULL DEFAULT false, -- shows the NEW tag on the Earn card
  created_at          TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE offerwalls ADD COLUMN IF NOT EXISTS logo TEXT NOT NULL DEFAULT '';
ALTER TABLE offerwalls ADD COLUMN IF NOT EXISTS is_new BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE offerwalls ADD COLUMN IF NOT EXISTS paused BOOLEAN NOT NULL DEFAULT false; -- shown as disabled; finished offers are still paid while enabled
ALTER TABLE offerwalls ADD COLUMN IF NOT EXISTS min_tier INT NOT NULL DEFAULT 0; -- lowest rank that can open it (lib/rank.ts), 0 = everyone
ALTER TABLE offerwalls ADD COLUMN IF NOT EXISTS logo_dark BOOLEAN; -- dark lettering: the site shows the logo light (NULL = not set yet)

-- One row per credited transaction and one per reversal (kind), so repeats are ignored.
CREATE TABLE IF NOT EXISTS offer_conversions (
  id           SERIAL PRIMARY KEY,
  offerwall_id INT NOT NULL REFERENCES offerwalls(id) ON DELETE CASCADE,
  txn_id       TEXT NOT NULL,
  kind         TEXT NOT NULL CHECK (kind IN ('credit','reversal')),
  user_id      INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  points       NUMERIC(14,2) NOT NULL,
  usd          NUMERIC(12,4),
  offer_name   TEXT,
  reversed     BOOLEAN NOT NULL DEFAULT false,
  ip           TEXT,
  created_at   TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (offerwall_id, txn_id, kind)
);
CREATE INDEX IF NOT EXISTS offer_conversions_user_idx ON offer_conversions(user_id);
-- was the member still on that offerwall's page when it was credited? NULL = credited before this was recorded (lib/rank.ts)
ALTER TABLE offer_conversions ADD COLUMN IF NOT EXISTS in_wall BOOLEAN;

-- Offerwall pages members have open right now (removed when they close the page)
CREATE TABLE IF NOT EXISTS offerwall_visits (
  id           TEXT PRIMARY KEY,
  user_id      INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  offerwall_id INT NOT NULL REFERENCES offerwalls(id) ON DELETE CASCADE,
  seen_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS offerwall_visits_user_idx ON offerwall_visits(user_id);
ALTER TABLE offerwall_visits ADD COLUMN IF NOT EXISTS opened_at TIMESTAMPTZ NOT NULL DEFAULT now();
ALTER TABLE users ADD COLUMN IF NOT EXISTS hide_profile BOOLEAN NOT NULL DEFAULT false; -- short name in the LIVE line, no stats card in chat
ALTER TABLE users ADD COLUMN IF NOT EXISTS early_leaves INT NOT NULL DEFAULT 0; -- went back from an offerwall before being credited

-- Rank benefits (Admin → Ranks, lib/rankPerks.ts)
CREATE TABLE IF NOT EXISTS certificate (id INT PRIMARY KEY CHECK (id = 1), cfn TEXT NOT NULL DEFAULT '', issued DATE, shown BOOLEAN NOT NULL DEFAULT false);
INSERT INTO certificate (id) VALUES (1) ON CONFLICT (id) DO NOTHING;
CREATE TABLE IF NOT EXISTS rank_settings (id INT PRIMARY KEY CHECK (id = 1), perks JSONB NOT NULL);
CREATE TABLE IF NOT EXISTS rank_claims (  -- free Sunday points that were taken
  user_id INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  day     DATE NOT NULL,
  PRIMARY KEY (user_id, day)
);
ALTER TABLE offer_conversions ADD COLUMN IF NOT EXISTS rank_bonus NUMERIC(14,2) NOT NULL DEFAULT 0; -- extra points for the member's rank
ALTER TABLE bonus_codes ADD COLUMN IF NOT EXISTS preview BOOLEAN NOT NULL DEFAULT false; -- shown early to high ranks

-- Virtual Game Card (lib/vgc.ts): each member's own card, needed to cash out while it's switched on in Admin → Game cards.
-- state: inactive (not activated yet) | active | stopped (a renewal took the balance below zero). activation: no rank, Silver, Gold, Platinum.
CREATE TABLE IF NOT EXISTS vgc_settings (
  id INT PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  enabled    BOOLEAN NOT NULL DEFAULT true,
  activation INT[] NOT NULL DEFAULT '{1000,1000,200,0}',
  renewal    INT NOT NULL DEFAULT 250
);
INSERT INTO vgc_settings (id) VALUES (1) ON CONFLICT (id) DO NOTHING;
CREATE TABLE IF NOT EXISTS vgc_cards (
  user_id      INT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  number       TEXT NOT NULL UNIQUE,
  pin_enc      TEXT NOT NULL,                -- encrypted
  state        TEXT NOT NULL DEFAULT 'inactive' CHECK (state IN ('inactive','active','stopped')),
  blocked      BOOLEAN NOT NULL DEFAULT false, -- by the admin
  valid_until  TIMESTAMPTZ,                  -- the Friday it renews on
  fails        INT NOT NULL DEFAULT 0,       -- wrong details in a row
  locked_until TIMESTAMPTZ,
  created_at   TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS vgc_cards_due_idx ON vgc_cards(valid_until) WHERE state = 'active';
-- What $1 is in every currency, updated once a day (lib/fx.ts)
CREATE TABLE IF NOT EXISTS fx_rates (id INT PRIMARY KEY DEFAULT 1 CHECK (id = 1), rates JSONB NOT NULL, at TIMESTAMPTZ NOT NULL DEFAULT now());

-- Every postback request, accepted or not, for troubleshooting.
CREATE TABLE IF NOT EXISTS postback_log (
  id           SERIAL PRIMARY KEY,
  offerwall_id INT REFERENCES offerwalls(id) ON DELETE CASCADE,
  slug         TEXT NOT NULL,
  ip           TEXT,
  query        TEXT NOT NULL,
  ok           BOOLEAN NOT NULL,
  result       TEXT NOT NULL,
  created_at   TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE postback_log ADD COLUMN IF NOT EXISTS retried_at TIMESTAMPTZ;

-- Cash-out options the admin adds (PayPal, gift cards, crypto, ...).
CREATE TABLE IF NOT EXISTS payout_methods (
  id          SERIAL PRIMARY KEY,
  name        TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  field_label TEXT NOT NULL DEFAULT 'Account',  -- what the user must enter, e.g. "PayPal email"
  logo        TEXT NOT NULL DEFAULT '',         -- '' = match from the name, a logo key, or an https image link
  min_points  INT NOT NULL DEFAULT 1000 CHECK (min_points >= 1),
  enabled     BOOLEAN NOT NULL DEFAULT true,
  sort        INT NOT NULL DEFAULT 0,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);
-- the admin sets any minimum per option (older databases had a fixed 1,000 floor)
ALTER TABLE payout_methods DROP CONSTRAINT IF EXISTS payout_methods_min_points_check;
-- kind 'credits' = users swap points for FlyDollar Credits (game); delivered as a personal redeem code when the admin approves
ALTER TABLE payout_methods ADD COLUMN IF NOT EXISTS kind TEXT NOT NULL DEFAULT 'payout';
ALTER TABLE payout_methods ADD COLUMN IF NOT EXISTS points_per_credit INT NOT NULL DEFAULT 1000;

ALTER TABLE payout_methods ADD COLUMN IF NOT EXISTS logo TEXT NOT NULL DEFAULT '';

CREATE TABLE IF NOT EXISTS withdrawals (
  id          SERIAL PRIMARY KEY,
  user_id     INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  method_id   INT REFERENCES payout_methods(id) ON DELETE SET NULL,
  method_name TEXT NOT NULL,
  points      INT NOT NULL CHECK (points > 0),
  usd_cents   INT NOT NULL,
  account     TEXT NOT NULL,
  status      TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','paid','rejected')),
  note        TEXT,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  handled_at  TIMESTAMPTZ
);
ALTER TABLE withdrawals ADD COLUMN IF NOT EXISTS credits INT NOT NULL DEFAULT 0;  -- credits cash-outs: how many credits
ALTER TABLE withdrawals ADD COLUMN IF NOT EXISTS code TEXT;                       -- credits cash-outs: the code made on approval
-- Automatic LTC cash-outs through Plisio (lib/cryptopay.ts). auto_state: '' not tried | sending | sent | check (unclear, the admin looks)
ALTER TABLE withdrawals ADD COLUMN IF NOT EXISTS auto_state TEXT NOT NULL DEFAULT '';
ALTER TABLE withdrawals ADD COLUMN IF NOT EXISTS auto_note  TEXT NOT NULL DEFAULT '';  -- for the admin: why it waits
ALTER TABLE withdrawals ADD COLUMN IF NOT EXISTS auto_at    TIMESTAMPTZ;
ALTER TABLE withdrawals ADD COLUMN IF NOT EXISTS payout_id  TEXT NOT NULL DEFAULT '';
ALTER TABLE withdrawals ADD COLUMN IF NOT EXISTS tx_url     TEXT NOT NULL DEFAULT '';
CREATE TABLE IF NOT EXISTS crypto_settings (
  id INT PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  enabled     BOOLEAN NOT NULL DEFAULT false,
  method_id   INT REFERENCES payout_methods(id) ON DELETE SET NULL,
  key_enc     TEXT NOT NULL DEFAULT '',      -- encrypted
  proxy_enc   TEXT NOT NULL DEFAULT '',      -- encrypted
  max_cents   INT NOT NULL DEFAULT 500,
  day_cents   INT NOT NULL DEFAULT 2500,
  first_waits BOOLEAN NOT NULL DEFAULT true
);
INSERT INTO crypto_settings (id) VALUES (1) ON CONFLICT (id) DO NOTHING;
-- kind 'giftcard' = instant: redeeming hands over one of the claim codes below. points_per_credit is then the price of 1 unit of currency.
ALTER TABLE payout_methods ADD COLUMN IF NOT EXISTS currency TEXT NOT NULL DEFAULT 'USD';
ALTER TABLE payout_methods ADD COLUMN IF NOT EXISTS countries TEXT[] NOT NULL DEFAULT '{}';  -- where it can be used, empty = everywhere
CREATE TABLE IF NOT EXISTS gift_codes (
  id            SERIAL PRIMARY KEY,
  method_id     INT REFERENCES payout_methods(id) ON DELETE SET NULL,
  code          TEXT NOT NULL,
  amount_cents  INT NOT NULL CHECK (amount_cents > 0),
  currency      TEXT NOT NULL,
  redeemed_at   TIMESTAMPTZ,                -- set = used, never handed out again
  withdrawal_id INT UNIQUE REFERENCES withdrawals(id) ON DELETE SET NULL,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX IF NOT EXISTS gift_codes_code_key ON gift_codes (translate(upper(code), ' -', ''));
CREATE INDEX IF NOT EXISTS gift_codes_free_idx ON gift_codes(method_id, amount_cents, id) WHERE redeemed_at IS NULL;
-- a code made for one user (credits cash-out) can only be redeemed by that user
ALTER TABLE bonus_codes ADD COLUMN IF NOT EXISTS user_id INT REFERENCES users(id) ON DELETE CASCADE;

CREATE TABLE IF NOT EXISTS chat_messages (
  id         SERIAL PRIMARY KEY,
  user_id    INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  body       TEXT NOT NULL,
  deleted    BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Private messages between a member and the site team (Support side of the chat panel).
CREATE TABLE IF NOT EXISTS support_messages (
  id         SERIAL PRIMARY KEY,
  user_id    INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,  -- the member the conversation belongs to
  from_staff BOOLEAN NOT NULL DEFAULT false,
  body       TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS support_messages_user_idx ON support_messages(user_id, id);

-- Pictures and PDFs in a support conversation (size limit in lib/supportLimits.ts)
CREATE TABLE IF NOT EXISTS support_files (
  id         SERIAL PRIMARY KEY,
  message_id INT NOT NULL UNIQUE REFERENCES support_messages(id) ON DELETE CASCADE,
  name       TEXT NOT NULL,
  mime       TEXT NOT NULL,
  size       INT NOT NULL,
  data       BYTEA NOT NULL
);

-- When each side last typed ("is typing…")
CREATE TABLE IF NOT EXISTS support_typing (
  user_id    INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,  -- the member the conversation belongs to
  from_staff BOOLEAN NOT NULL,
  at         TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, from_staff)
);

-- Ready-made settings for TimeWall and CPX Research (switched off until the admin adds the
-- app id and secret). Existing rows are never overwritten.
INSERT INTO offerwalls (slug, name, category, description, sort, iframe_url, iframe_sig_algo, iframe_sig_template,
  p_user, p_txn, p_amount, p_usd, p_status, reversal_values, hash_param, hash_algo, hash_template, ok_response, postback_query, max_points_per_usd)
VALUES
 ('timewall', 'TimeWall', 'offers', 'Tasks, offers and quick jobs', 1,
  'https://timewall.io/users/login?oid={app_id}&uid={user_id}', 'none', '',
  'userID', 'transactionID', 'currencyAmount', 'revenue', 'type', 'chargeback', 'hash', 'sha256', '{userID}{revenue}{secret}', 'OK',
  'userID={userID}&transactionID={transactionID}&revenue={revenue}&currencyAmount={currencyAmount}&hash={hash}&type={type}', 1000),
 ('cpx', 'CPX Research', 'surveys', 'Paid surveys', 2,
  'https://offers.cpx-research.com/index.php?app_id={app_id}&ext_user_id={user_id}&secure_hash={sig}&username={username}&email={email}',
  'md5', '{user_id}-{secret}',
  'user_id', 'trans_id', 'amount_local', 'amount_usd', 'status', '2', 'hash', 'md5', '{trans_id}-{secret}', 'OK',
  'status={status}&trans_id={trans_id}&user_id={user_id}&amount_local={amount_local}&amount_usd={amount_usd}&hash={secure_hash}', 0)
ON CONFLICT (slug) DO NOTHING;
-- CPX Research's logo is black, so it starts lightened; the admin can change it per wall
UPDATE offerwalls SET logo_dark = (slug = 'cpx') WHERE logo_dark IS NULL;
`;

async function migrate() {
  const p = pool();
  await p.query(SCHEMA);
  const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD;
  if (email && password) {
    const hash = await bcrypt.hash(password, 10);
    await p.query(
      `INSERT INTO users (email, name, password_hash, role)
       VALUES ($1, 'Admin', $2, 'admin')
       ON CONFLICT (email) DO UPDATE SET role = 'admin'`,
      [email, hash]
    );
  }
}

/** Runs once per server instance: creates tables if missing, seeds the admin. */
export function ready(): Promise<void> {
  if (!global.__schemaReady) {
    global.__schemaReady = migrate().catch((e) => {
      global.__schemaReady = undefined;
      throw e;
    });
  }
  return global.__schemaReady;
}

export async function query<T extends QueryResultRow = any>(
  text: string,
  params: unknown[] = []
): Promise<T[]> {
  await ready();
  const r = await pool().query<T>(text, params);
  return r.rows;
}

export async function one<T extends QueryResultRow = any>(
  text: string,
  params: unknown[] = []
): Promise<T | null> {
  return (await query<T>(text, params))[0] ?? null;
}

export async function tx<T>(fn: (q: typeof query) => Promise<T>): Promise<T> {
  await ready();
  const client = await pool().connect();
  try {
    await client.query("BEGIN");
    const q = async (text: string, params: unknown[] = []) =>
      (await client.query(text, params)).rows as any[];
    const out = await fn(q as typeof query);
    await client.query("COMMIT");
    return out;
  } catch (e) {
    await client.query("ROLLBACK");
    throw e;
  } finally {
    client.release();
  }
}
