-- 015_equb_dual_mode.sql
-- Extends the Equb system with a `mode` column (solo vs group) and the
-- tables required for group cycles. Solo cycles keep working unchanged —
-- they simply carry mode='solo' and have no members/payouts.

ALTER TABLE equb_cycles
  ADD COLUMN IF NOT EXISTS mode TEXT NOT NULL DEFAULT 'solo'
    CHECK (mode IN ('solo', 'group')),
  ADD COLUMN IF NOT EXISTS admin_role TEXT NOT NULL DEFAULT 'both'
    CHECK (admin_role IN ('admin', 'participant', 'both')),
  ADD COLUMN IF NOT EXISTS payout_creates_income BOOLEAN NOT NULL DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS payout_wallet_id INTEGER REFERENCES wallets(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS start_date DATE;

CREATE INDEX IF NOT EXISTS equb_cycles_mode_idx ON equb_cycles (user_id, mode);

-- One row per group member. `payout_week` = which week (1..total_weeks) this
-- member takes the pot. Enforced unique per cycle so no two members take the
-- pot on the same week.
CREATE TABLE equb_members (
  id            SERIAL PRIMARY KEY,
  user_id       INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  cycle_id      INTEGER NOT NULL REFERENCES equb_cycles(id) ON DELETE CASCADE,
  name          TEXT NOT NULL,
  phone         TEXT NOT NULL DEFAULT '',
  payout_week   INTEGER NOT NULL CHECK (payout_week > 0),
  is_active     BOOLEAN NOT NULL DEFAULT TRUE,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (cycle_id, payout_week)
);

CREATE INDEX equb_members_cycle_idx ON equb_members (cycle_id, payout_week);

-- One row per member per week they've paid. Unique ensures a member can't
-- pay the same week twice.
CREATE TABLE equb_member_payments (
  id            SERIAL PRIMARY KEY,
  user_id       INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  cycle_id      INTEGER NOT NULL REFERENCES equb_cycles(id) ON DELETE CASCADE,
  member_id     INTEGER NOT NULL REFERENCES equb_members(id) ON DELETE CASCADE,
  week_no       INTEGER NOT NULL CHECK (week_no > 0),
  amount        NUMERIC(14,2) NOT NULL CHECK (amount > 0),
  paid_at       TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  note          TEXT NOT NULL DEFAULT '',
  UNIQUE (cycle_id, member_id, week_no)
);

CREATE INDEX equb_member_payments_cycle_week_idx
  ON equb_member_payments (cycle_id, week_no);

-- One row per payout week. Who received the pot that week, and (optionally)
-- whether the income transaction was created.
CREATE TABLE equb_payouts (
  id            SERIAL PRIMARY KEY,
  user_id       INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  cycle_id      INTEGER NOT NULL REFERENCES equb_cycles(id) ON DELETE CASCADE,
  week_no       INTEGER NOT NULL CHECK (week_no > 0),
  member_id     INTEGER NOT NULL REFERENCES equb_members(id) ON DELETE RESTRICT,
  amount        NUMERIC(14,2) NOT NULL CHECK (amount > 0),
  received_at   TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  transaction_id BIGINT REFERENCES transactions(id) ON DELETE SET NULL,
  note          TEXT NOT NULL DEFAULT '',
  UNIQUE (cycle_id, week_no)
);

CREATE INDEX equb_payouts_cycle_idx ON equb_payouts (cycle_id, week_no);

CREATE TRIGGER equb_members_set_updated_at
BEFORE UPDATE ON equb_members
FOR EACH ROW EXECUTE FUNCTION set_updated_at();