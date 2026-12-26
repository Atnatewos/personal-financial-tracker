-- 003_categories.sql
-- Categories are seeded from packages/shared/src/config/categories.js.
-- A category is either an income or an expense type; budgets apply to expense.

CREATE TABLE categories (
  id          SERIAL PRIMARY KEY,
  key         TEXT NOT NULL UNIQUE,
  kind        TEXT NOT NULL CHECK (kind IN ('income', 'expense')),
  label       TEXT NOT NULL,
  icon        TEXT NOT NULL DEFAULT 'circle',
  color       TEXT NOT NULL DEFAULT '#94A3B8',
  sort_order  INTEGER NOT NULL DEFAULT 0,
  is_archived BOOLEAN NOT NULL DEFAULT FALSE,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX categories_kind_sort_idx ON categories (kind, sort_order, id);

CREATE TRIGGER categories_set_updated_at
BEFORE UPDATE ON categories
FOR EACH ROW EXECUTE FUNCTION set_updated_at();