-- 010_wallet_name_unique.sql
-- Wallets are keyed by name for seeding idempotency. Without this UNIQUE
-- constraint, ON CONFLICT DO NOTHING has nothing to conflict on and the seed
-- script inserts duplicates on every run.

ALTER TABLE wallets ADD CONSTRAINT wallets_name_unique UNIQUE (name);
