-- 002_wallets.sql
-- Wallets represent money containers (Cash, Telebirr, CBE Bank, ...).
-- `initial_balance` is set once (opening) and never mutated by transactions.
-- `balance` is the current derived value, kept in sync by transaction.service.js.

CREATE TABLE wallets (
  id              SERIAL PRIMARY KEY,
  name            TEXT NOT NULL,
  color           TEXT NOT NULL DEFAULT '#0088FF',
  icon            TEXT NOT NULL DEFAULT 'wallet',
  initial_balance NUMERIC(14,2) NOT NULL DEFAULT 0,
  balance         NUMERIC(14,2) NOT NULL DEFAULT 0,
  sort_order      INTEGER NOT NULL DEFAULT 0,
  is_archived     BOOLEAN NOT NULL DEFAULT FALSE,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX wallets_sort_idx ON wallets (sort_order, id);

CREATE TRIGGER wallets_set_updated_at
BEFORE UPDATE ON wallets
FOR EACH ROW EXECUTE FUNCTION set_updated_at();