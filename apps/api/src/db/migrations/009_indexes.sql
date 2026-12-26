-- 009_indexes.sql
-- Cross-table indexes that support the API's read patterns.
-- Per-table indexes live alongside their tables; this file holds the
-- cross-cutting ones so they're easy to audit in one place.

-- Stats: month-scoped aggregates across all wallets
CREATE INDEX IF NOT EXISTS transactions_type_occurred_idx
  ON transactions (type, occurred_at);

-- History: search-by-note (case-insensitive substring) uses pg_trgm if available
-- Create the extension opportunistically; ignore if not permitted.
DO $$
BEGIN
  CREATE EXTENSION IF NOT EXISTS pg_trgm;
EXCEPTION WHEN insufficient_privilege THEN
  NULL; -- extension not available; substring search falls back to ILIKE
END
$$;

DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_extension WHERE extname = 'pg_trgm') THEN
    EXECUTE 'CREATE INDEX IF NOT EXISTS transactions_note_trgm_idx ON transactions USING gin (note gin_trgm_ops)';
  END IF;
END
$$;