-- 006_equb.sql
-- Equb(እቁብ) is a rotating savings circle. One active cycle at a time.
-- Each payment logs a week number and the wallet it was drawn from.
-- `next_payout_date` is a real DATE (no more hardcoded strings).

CREATE TABLE equb_cycles (
  id               SERIAL PRIMARY KEY,
  name             TEXT NOT NULL DEFAULT 'Weekly Equb',
  weekly_amount    NUMERIC(14,2) NOT NULL CHECK (weekly_amount > 0),
  total_weeks      INTEGER NOT NULL CHECK (total_weeks > 0),
  current_week     INTEGER NOT NULL DEFAULT 0 CHECK (current_week >= 0 AND current_week <= total_weeks),
  next_payout_date DATE,
  wallet_id        INTEGER REFERENCES wallets(id) ON DELETE SET NULL,
  is_active        BOOLEAN NOT NULL DEFAULT TRUE,
  created_at       TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at       TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX equb_cycles_active_idx ON equb_cycles (is_active) WHERE is_active = TRUE;

CREATE TABLE equb_payments (
  id          SERIAL PRIMARY KEY,
  cycle_id    INTEGER NOT NULL REFERENCES equb_cycles(id) ON DELETE CASCADE,
  week_no     INTEGER NOT NULL CHECK (week_no > 0),
  amount      NUMERIC(14,2) NOT NULL CHECK (amount > 0),
  wallet_id   INTEGER NOT NULL REFERENCES wallets(id) ON DELETE RESTRICT,
  transaction_id BIGINT REFERENCES transactions(id) ON DELETE SET NULL,
  paid_at     TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (cycle_id, week_no)
);

CREATE INDEX equb_payments_cycle_idx ON equb_payments (cycle_id, week_no);

CREATE TRIGGER equb_cycles_set_updated_at
BEFORE UPDATE ON equb_cycles
FOR EACH ROW EXECUTE FUNCTION set_updated_at();