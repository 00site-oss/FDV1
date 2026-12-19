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

CREATE TABLE IF NOT EXISTS points_ledger (
  id         SERIAL PRIMARY KEY,
  user_id    INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  delta      NUMERIC(12,2) NOT NULL,
  reason     TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS points_ledger_user_idx ON points_ledger(user_id);

CREATE TABLE IF NOT EXISTS quizzes (
  id                 SERIAL PRIMARY KEY,
  title              TEXT NOT NULL,
  description        TEXT NOT NULL DEFAULT '',
  reward_points      NUMERIC(8,2) NOT NULL DEFAULT 2.50,
  time_limit_seconds INT NOT NULL DEFAULT 300,
  archived           BOOLEAN NOT NULL DEFAULT false,
  created_at         TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS questions (
  id            SERIAL PRIMARY KEY,
  quiz_id       INT NOT NULL REFERENCES quizzes(id) ON DELETE CASCADE,
  position      INT NOT NULL,
  prompt        TEXT NOT NULL,
  options       JSONB NOT NULL,
  correct_index INT NOT NULL
);
CREATE INDEX IF NOT EXISTS questions_quiz_idx ON questions(quiz_id, position);

-- One row = one quiz offered to one user by an admin "initiate".
CREATE TABLE IF NOT EXISTS offers (
  id           SERIAL PRIMARY KEY,
  quiz_id      INT NOT NULL REFERENCES quizzes(id) ON DELETE CASCADE,
  user_id      INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  status       TEXT NOT NULL DEFAULT 'pending'
               CHECK (status IN ('pending','declined','in_progress','completed','abandoned')),
  created_at   TIMESTAMPTZ NOT NULL DEFAULT now(),
  responded_at TIMESTAMPTZ,
  started_at   TIMESTAMPTZ,
  deadline_at  TIMESTAMPTZ,
  submitted_at TIMESTAMPTZ,
  score        INT,
  total        INT,
  stars        NUMERIC(3,2),
  on_time      BOOLEAN,
  flagged      BOOLEAN NOT NULL DEFAULT false,
  flag_note    TEXT,
  base_pay     NUMERIC(8,2),
  multiplier   NUMERIC(4,2),
  bonus        NUMERIC(8,2),
  payout       NUMERIC(8,2),
  rank_name    TEXT
);
-- columns for databases created before payouts existed
ALTER TABLE offers ADD COLUMN IF NOT EXISTS base_pay   NUMERIC(8,2);
ALTER TABLE offers ADD COLUMN IF NOT EXISTS multiplier NUMERIC(4,2);
ALTER TABLE offers ADD COLUMN IF NOT EXISTS bonus      NUMERIC(8,2);
ALTER TABLE offers ADD COLUMN IF NOT EXISTS payout     NUMERIC(8,2);
ALTER TABLE offers ADD COLUMN IF NOT EXISTS rank_name  TEXT;

DO $$ BEGIN
  IF (SELECT data_type FROM information_schema.columns
      WHERE table_name = 'points_ledger' AND column_name = 'delta') = 'integer' THEN
    ALTER TABLE points_ledger ALTER COLUMN delta TYPE NUMERIC(12,2);
  END IF;
  IF (SELECT data_type FROM information_schema.columns
      WHERE table_name = 'quizzes' AND column_name = 'reward_points') = 'integer' THEN
    ALTER TABLE quizzes ALTER COLUMN reward_points TYPE NUMERIC(8,2);
    ALTER TABLE quizzes ALTER COLUMN reward_points SET DEFAULT 2.50;
  END IF;
END $$;

-- Admin "bonus events": a fixed amount added to every quiz paid out while active.
CREATE TABLE IF NOT EXISTS bonus_events (
  id         SERIAL PRIMARY KEY,
  label      TEXT NOT NULL,
  amount     NUMERIC(8,2) NOT NULL CHECK (amount > 0),
  active     BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS offers_user_idx ON offers(user_id, status);
CREATE UNIQUE INDEX IF NOT EXISTS offers_one_active
  ON offers(quiz_id, user_id) WHERE status IN ('pending','in_progress');

-- Suspension fields
ALTER TABLE users ADD COLUMN IF NOT EXISTS suspended BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE users ADD COLUMN IF NOT EXISTS suspended_at TIMESTAMPTZ;

-- Browse-and-find tasks (stored in the quizzes/offers tables)
ALTER TABLE quizzes ADD COLUMN IF NOT EXISTS instructions  TEXT NOT NULL DEFAULT '';
ALTER TABLE quizzes ADD COLUMN IF NOT EXISTS search_phrase TEXT;
ALTER TABLE quizzes ADD COLUMN IF NOT EXISTS start_url     TEXT;
ALTER TABLE quizzes ADD COLUMN IF NOT EXISTS target_url    TEXT;
ALTER TABLE quizzes ADD COLUMN IF NOT EXISTS find_prompt   TEXT;
ALTER TABLE quizzes ADD COLUMN IF NOT EXISTS find_answer   TEXT;
ALTER TABLE offers ADD COLUMN IF NOT EXISTS searched_at      TIMESTAMPTZ;
ALTER TABLE offers ADD COLUMN IF NOT EXISTS opened_at        TIMESTAMPTZ;
ALTER TABLE offers ADD COLUMN IF NOT EXISTS copied_at        TIMESTAMPTZ;
ALTER TABLE offers ADD COLUMN IF NOT EXISTS submitted_url    TEXT;
ALTER TABLE offers ADD COLUMN IF NOT EXISTS submitted_answer TEXT;
ALTER TABLE offers ADD COLUMN IF NOT EXISTS attempts         INT NOT NULL DEFAULT 0;

-- Appeals
CREATE TABLE IF NOT EXISTS appeals (
  id          SERIAL PRIMARY KEY,
  user_id     INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  message     TEXT NOT NULL,
  status      TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','approved','rejected')),
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  reviewed_at TIMESTAMPTZ,
  reviewer_id INT REFERENCES users(id)
);
CREATE INDEX IF NOT EXISTS appeals_user_idx ON appeals(user_id);
CREATE INDEX IF NOT EXISTS appeals_status_idx ON appeals(status) WHERE status = 'pending';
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
