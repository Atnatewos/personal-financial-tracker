-- 011_multi_user.sql
-- Multi-user refactor: add email / phone / password_hash / name to users,
-- add user_id FK to every data table, and backfill existing singleton data.
--
-- Safety: since the app is still in dev with one user, we assume all existing
-- rows belong to the first user created (id = 1). A fresh DB or reset will
-- have zero rows anyway.

-- ── users: extend schema ─────────────────────────────────────────────────
ALTER TABLE users
  ADD COLUMN name            TEXT,
  ADD COLUMN email           TEXT,
  ADD COLUMN phone           TEXT,
  ADD COLUMN password_hash   TEXT,
  ADD COLUMN is_active       BOOLEAN NOT NULL DEFAULT TRUE;

-- Drop the singleton constraint (id = 1) so we can have many users
ALTER TABLE users DROP CONSTRAINT IF EXISTS users_id_check;

-- Unique constraints on email/phone (nullable so either can be absent)
ALTER TABLE users
  ADD CONSTRAINT users_email_unique  UNIQUE (email),
  ADD CONSTRAINT users_phone_unique  UNIQUE (phone);

-- CHECK: at least one of email/phone/password_hash must be set for a real
-- account. For the legacy seed row, password_hash may be NULL — but after
-- onboarding the user sets one. We don't enforce email-or-phone NOT NULL at
-- the DB level; validators in the API enforce that.

-- Reset the primary key sequence so new users get id > existing max
SELECT setval(pg_get_serial_sequence('users', 'id'), COALESCE((SELECT MAX(id) FROM users), 1));

-- ── user_id FK on all data tables ────────────────────────────────────────
-- Each table gets:
--   user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE
-- Backfill: assign every existing row to user id = 1 (the singleton).

-- wallets
ALTER TABLE wallets ADD COLUMN user_id INTEGER REFERENCES users(id) ON DELETE CASCADE;
UPDATE wallets SET user_id = 1 WHERE user_id IS NULL;
ALTER TABLE wallets ALTER COLUMN user_id SET NOT NULL;
-- wallets.name uniqueness becomes per-user
ALTER TABLE wallets DROP CONSTRAINT IF EXISTS wallets_name_unique;
ALTER TABLE wallets ADD CONSTRAINT wallets_name_per_user_unique UNIQUE (user_id, name);
CREATE INDEX wallets_user_idx ON wallets (user_id, sort_order, id);

-- categories
ALTER TABLE categories ADD COLUMN user_id INTEGER REFERENCES users(id) ON DELETE CASCADE;
UPDATE categories SET user_id = 1 WHERE user_id IS NULL;
ALTER TABLE categories ALTER COLUMN user_id SET NOT NULL;
ALTER TABLE categories DROP CONSTRAINT IF EXISTS categories_key_key;
ALTER TABLE categories ADD CONSTRAINT categories_key_per_user_unique UNIQUE (user_id, key);
CREATE INDEX categories_user_idx ON categories (user_id, kind, sort_order, id);

-- transactions
ALTER TABLE transactions ADD COLUMN user_id INTEGER REFERENCES users(id) ON DELETE CASCADE;
UPDATE transactions SET user_id = 1 WHERE user_id IS NULL;
ALTER TABLE transactions ALTER COLUMN user_id SET NOT NULL;
CREATE INDEX transactions_user_occurred_idx ON transactions (user_id, occurred_at DESC);
CREATE INDEX transactions_user_type_idx ON transactions (user_id, type, occurred_at DESC);

-- debts
ALTER TABLE debts ADD COLUMN user_id INTEGER REFERENCES users(id) ON DELETE CASCADE;
UPDATE debts SET user_id = 1 WHERE user_id IS NULL;
ALTER TABLE debts ALTER COLUMN user_id SET NOT NULL;
CREATE INDEX debts_user_idx ON debts (user_id, type);

-- debt_payments
ALTER TABLE debt_payments ADD COLUMN user_id INTEGER REFERENCES users(id) ON DELETE CASCADE;
UPDATE debt_payments SET user_id = 1 WHERE user_id IS NULL;
ALTER TABLE debt_payments ALTER COLUMN user_id SET NOT NULL;
CREATE INDEX debt_payments_user_idx ON debt_payments (user_id, debt_id, paid_at DESC);

-- equb_cycles
ALTER TABLE equb_cycles ADD COLUMN user_id INTEGER REFERENCES users(id) ON DELETE CASCADE;
UPDATE equb_cycles SET user_id = 1 WHERE user_id IS NULL;
ALTER TABLE equb_cycles ALTER COLUMN user_id SET NOT NULL;
CREATE INDEX equb_cycles_user_idx ON equb_cycles (user_id, is_active);

-- equb_payments
ALTER TABLE equb_payments ADD COLUMN user_id INTEGER REFERENCES users(id) ON DELETE CASCADE;
UPDATE equb_payments SET user_id = 1 WHERE user_id IS NULL;
ALTER TABLE equb_payments ALTER COLUMN user_id SET NOT NULL;
CREATE INDEX equb_payments_user_idx ON equb_payments (user_id, cycle_id, week_no);

-- budgets
ALTER TABLE budgets ADD COLUMN user_id INTEGER REFERENCES users(id) ON DELETE CASCADE;
UPDATE budgets SET user_id = 1 WHERE user_id IS NULL;
ALTER TABLE budgets ALTER COLUMN user_id SET NOT NULL;
-- budgets.category_id uniqueness becomes per-user
ALTER TABLE budgets DROP CONSTRAINT IF EXISTS budgets_category_id_key;
ALTER TABLE budgets ADD CONSTRAINT budgets_category_per_user_unique UNIQUE (user_id, category_id);
CREATE INDEX budgets_user_idx ON budgets (user_id, category_id);

-- recurring_bills
ALTER TABLE recurring_bills ADD COLUMN user_id INTEGER REFERENCES users(id) ON DELETE CASCADE;
UPDATE recurring_bills SET user_id = 1 WHERE user_id IS NULL;
ALTER TABLE recurring_bills ALTER COLUMN user_id SET NOT NULL;
CREATE INDEX recurring_bills_user_idx ON recurring_bills (user_id, next_due_date) WHERE is_active = TRUE;