-- seed.sql
-- Idempotent default data: a placeholder user PIN is set by scripts/seed.js
-- (it needs bcrypt). This file only seeds wallets, categories and budgets.
-- Safe to re-run — every INSERT uses ON CONFLICT.

-- Default wallets (keyed by name for idempotency)
INSERT INTO wallets (name, color, icon, sort_order)
VALUES
  ('Cash',       '#10B981', 'banknote',    1),
  ('Telebirr',   '#0088FF', 'smartphone',  2),
  ('CBE Bank',   '#F25C05', 'landmark',    3)
ON CONFLICT DO NOTHING;

-- Default expense categories
INSERT INTO categories (key, kind, label, icon, color, sort_order)
VALUES
  ('food',       'expense', 'Food & Coffee', 'utensils',        '#F25C05', 1),
  ('transport',  'expense', 'Transport',     'car',             '#0088FF', 2),
  ('rent',       'expense', 'Rent & Bills',  'home',            '#8B5CF6', 3),
  ('phone',      'expense', 'Phone & Data',  'wifi',            '#06B6D4', 4),
  ('family',     'expense', 'Family',        'users',           '#EC4899', 5),
  ('health',     'expense', 'Health',        'heart-pulse',     '#EF4444', 6),
  ('shopping',   'expense', 'Shopping',      'shopping-bag',    '#EAB308', 7),
  ('other',      'expense', 'Other',         'more-horizontal', '#94A3B8', 8)
ON CONFLICT (key) DO NOTHING;

-- Default income categories
INSERT INTO categories (key, kind, label, icon, color, sort_order)
VALUES
  ('salary',       'income', 'Salary',         'briefcase',   '#10B981', 1),
  ('side_income',  'income', 'Side Income',    'trending-up', '#0088FF', 2),
  ('gift',         'income', 'Gift / Bonus',   'gift',        '#F25C05', 3),
  ('other_income', 'income', 'Other',          'plus-circle', '#94A3B8', 4)
ON CONFLICT (key) DO NOTHING;

-- Default budgets for expense categories (monthly caps from shared config)
INSERT INTO budgets (category_id, monthly_cap, warn_threshold)
SELECT c.id, v.cap, 0.90
FROM (VALUES
  ('food',       6000),
  ('transport',  4000),
  ('rent',      12000),
  ('phone',      1500),
  ('family',     5000),
  ('health',     2000),
  ('shopping',   3500),
  ('other',      2000)
) AS v(key, cap)
JOIN categories c ON c.key = v.key
ON CONFLICT (category_id) DO NOTHING;

-- Default Equb cycle (only if none exists)
INSERT INTO equb_cycles (name, weekly_amount, total_weeks, current_week, wallet_id)
SELECT 'Weekly Equb', 1000, 20, 0, w.id
FROM wallets w
WHERE w.name = 'Cash'
  AND NOT EXISTS (SELECT 1 FROM equb_cycles WHERE is_active = TRUE)
LIMIT 1;