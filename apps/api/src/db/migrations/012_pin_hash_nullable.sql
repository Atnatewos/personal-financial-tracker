-- 012_pin_hash_nullable.sql
-- Multi-user auth: PIN is now optional (app-lock set in Settings, not a
-- required signup credential). Make pin_hash nullable so registration can
-- insert a user without a PIN.

ALTER TABLE users ALTER COLUMN pin_hash DROP NOT NULL;

-- Sanity: keep a check that a real account has a password_hash OR a legacy
-- pin_hash (for pre-existing rows).
ALTER TABLE users
  ADD CONSTRAINT users_auth_method_check
  CHECK (password_hash IS NOT NULL OR pin_hash IS NOT NULL);
