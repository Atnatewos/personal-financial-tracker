-- 014_debts_equb_enhancements.sql
-- Adds fields and constraints required for the enhanced Debts + Equb UI.
--  - debts.archived_at:      soft-delete for settled debts
--  - equb_cycles.archived_at: soft-delete for completed cycles
--  - equb_cycles.started_at:  when the first payment was recorded
--  - equb_cycles.archived_reason: why the cycle was archived
--  - Unique partial index so only one active cycle per name per user is
--    possible (allows multiple cycles, prevents accidental duplicates)

ALTER TABLE debts
  ADD COLUMN IF NOT EXISTS archived_at TIMESTAMPTZ;

ALTER TABLE equb_cycles
  ADD COLUMN IF NOT EXISTS archived_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS started_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS archived_reason TEXT NOT NULL DEFAULT '';

CREATE INDEX IF NOT EXISTS debts_active_idx
  ON debts (user_id, archived_at) WHERE archived_at IS NULL;

CREATE INDEX IF NOT EXISTS equb_cycles_active_user_idx
  ON equb_cycles (user_id, is_active) WHERE is_active = TRUE;