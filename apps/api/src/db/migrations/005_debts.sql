-- 005_debts.sql
-- Debts track money lent out (`lent` — owed to me) and money borrowed
-- (`owed` — I owe). `paid` is denormalized for fast reads and is kept in sync
-- by debt.service.js. `debt_payments` is the source of truth for partial
-- repayment history.

CREATE TABLE debts (
  id          SERIAL PRIMARY KEY,
  person      TEXT NOT NULL,
  type        TEXT NOT NULL CHECK (type IN ('lent', 'owed')),
  amount      NUMERIC(14,2) NOT NULL CHECK (amount > 0),
  paid        NUMERIC(14,2) NOT NULL DEFAULT 0 CHECK (paid >= 0 AND paid <= amount),
  due_date    DATE,
  note        TEXT NOT NULL DEFAULT '',
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX debts_type_idx ON debts (type);
CREATE INDEX debts_due_date_idx ON debts (due_date);

CREATE TABLE debt_payments (
  id          SERIAL PRIMARY KEY,
  debt_id     INTEGER NOT NULL REFERENCES debts(id) ON DELETE CASCADE,
  amount      NUMERIC(14,2) NOT NULL CHECK (amount > 0),
  paid_at     TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  note        TEXT NOT NULL DEFAULT ''
);

CREATE INDEX debt_payments_debt_idx ON debt_payments (debt_id, paid_at DESC);

CREATE TRIGGER debts_set_updated_at
BEFORE UPDATE ON debts
FOR EACH ROW EXECUTE FUNCTION set_updated_at();