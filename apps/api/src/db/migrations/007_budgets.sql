-- 007_budgets.sql
-- Monthly budget caps per expense category. One row per category.
-- `warn_threshold` is a 0..1 fraction (e.g. 0.9 = warn at 90% spent).

CREATE TABLE budgets (
  id              SERIAL PRIMARY KEY,
  category_id     INTEGER NOT NULL UNIQUE REFERENCES categories(id) ON DELETE CASCADE,
  monthly_cap     NUMERIC(14,2) NOT NULL CHECK (monthly_cap >= 0),
  warn_threshold  NUMERIC(3,2) NOT NULL DEFAULT 0.90 CHECK (warn_threshold >= 0 AND warn_threshold <= 1),
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TRIGGER budgets_set_updated_at
BEFORE UPDATE ON budgets
FOR EACH ROW EXECUTE FUNCTION set_updated_at();