-- 004_transactions.sql
-- Unified transaction table: income | expense | transfer.
-- - income / expense require category_id (FK to categories) and set to_wallet_id NULL
-- - transfer requires to_wallet_id and sets category_id NULL
-- A CHECK constraint enforces the shape so a malformed row can never exist.

CREATE TABLE transactions (
  id            BIGSERIAL PRIMARY KEY,
  type          TEXT NOT NULL CHECK (type IN ('income', 'expense', 'transfer')),
  amount        NUMERIC(14,2) NOT NULL CHECK (amount > 0),
  wallet_id     INTEGER NOT NULL REFERENCES wallets(id) ON DELETE RESTRICT,
  to_wallet_id  INTEGER REFERENCES wallets(id) ON DELETE RESTRICT,
  category_id   INTEGER REFERENCES categories(id) ON DELETE RESTRICT,
  note          TEXT NOT NULL DEFAULT '',
  receipt_url   TEXT,
  occurred_at   TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CHECK (
    (type = 'transfer' AND category_id IS NULL AND to_wallet_id IS NOT NULL AND wallet_id <> to_wallet_id)
    OR
    (type IN ('income','expense') AND category_id IS NOT NULL AND to_wallet_id IS NULL)
  )
);

CREATE INDEX transactions_occurred_at_idx ON transactions (occurred_at DESC);
CREATE INDEX transactions_wallet_idx ON transactions (wallet_id, occurred_at DESC);
CREATE INDEX transactions_category_idx ON transactions (category_id, occurred_at DESC);
CREATE INDEX transactions_type_idx ON transactions (type, occurred_at DESC);

CREATE TRIGGER transactions_set_updated_at
BEFORE UPDATE ON transactions
FOR EACH ROW EXECUTE FUNCTION set_updated_at();