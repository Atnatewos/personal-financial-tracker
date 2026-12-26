-- 013_users_id_serial.sql
-- The original `001_users.sql` defined `users.id SMALLINT PRIMARY KEY DEFAULT 1
-- CHECK (id = 1)` — a singleton pattern. Multi-user refactor dropped the CHECK
-- but left `DEFAULT 1`, so every new user insert collides on id = 1.
--
-- This migration:
--   1. Creates a sequence for users.id
--   2. Sets it to start after the current max(id)
--   3. Sets users.id default to nextval(sequence) — so future inserts auto-assign
--   4. Adds UNIQUE / PRIMARY KEY (already exists) — no-op
--   5. Creates matching sequence for users if the table is empty → starts at 1

-- Create a sequence owned by users.id
CREATE SEQUENCE IF NOT EXISTS users_id_seq
  AS INTEGER
  OWNED BY users.id;

-- Point users.id at the sequence
ALTER TABLE users ALTER COLUMN id SET DEFAULT nextval('users_id_seq');

-- Advance the sequence past the current max so new inserts never collide
SELECT setval(
  'users_id_seq',
  COALESCE((SELECT MAX(id) FROM users), 0) + 1,
  false
);