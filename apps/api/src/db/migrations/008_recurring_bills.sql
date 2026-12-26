-- 008_recurring_bills.sql
-- Recurring bills (rent, phone, internet, ...) for Home "due this week" strip.
-- `day_of_month` is 1..31. `next_due_date` is maintained by the app.

CREATE TABLE recurring_bills (
  id              SERIAL PRIMARY KEY,
  name            TEXT NOT NULL,
  amount          NUMERIC(14,2) NOT NULL CHECK (amount > 0),
  category_id     INTEGER REFERENCES categories(id) ON DELETE SET NULL,
  day_of_month    INTEGER NOT NULL CHECK (day_of_month BETWEEN 1 AND 31),
  next_due_date   DATE NOT NULL,
  is_active       BOOLEAN NOT NULL DEFAULT TRUE,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX recurring_bills_due_idx ON recurring_bills (next_due_date) WHERE is_active = TRUE;

CREATE TRIGGER recurring_bills_set_updated_at
BEFORE UPDATE ON recurring_bills
FOR EACH ROW EXECUTE FUNCTION set_updated_at();