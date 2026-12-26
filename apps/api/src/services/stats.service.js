/**
 * @file apps/api/src/services/stats.service.js
 *
 * Monthly stats — scoped by user_id.
 */

const { query } = require('../db/pool');
const env = require('../config/env');

function currentMonthRange() {
  const now = new Date();
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: env.app.timezone,
    year: 'numeric',
    month: '2-digit',
  }).formatToParts(now);
  const year = Number(parts.find((p) => p.type === 'year').value);
  const month = Number(parts.find((p) => p.type === 'month').value);

  const fromLocal = `${year}-${String(month).padStart(2, '0')}-01T00:00:00`;
  const nextMonth = month === 12 ? 1 : month + 1;
  const nextYear = month === 12 ? year + 1 : year;
  const toLocal = `${nextYear}-${String(nextMonth).padStart(2, '0')}-01T00:00:00`;

  return { from: fromLocal, to: toLocal };
}

async function getMonthlyStats(userId) {
  const { from, to } = currentMonthRange();

  const totalsSql = `
    SELECT
      COALESCE(SUM(CASE WHEN type = 'income'  THEN amount ELSE 0 END), 0) AS inflow,
      COALESCE(SUM(CASE WHEN type = 'expense' THEN amount ELSE 0 END), 0) AS outflow
    FROM transactions
    WHERE user_id = $4
      AND occurred_at >= ($1::timestamp AT TIME ZONE $3)
      AND occurred_at <  ($2::timestamp AT TIME ZONE $3)
  `;
  const totals = await query(totalsSql, [from, to, env.app.timezone, userId]);
  const inflow = Number(totals.rows[0].inflow);
  const outflow = Number(totals.rows[0].outflow);

  const categorySql = `
    SELECT c.id AS category_id, c.key, c.label, c.icon, c.color,
           COALESCE(SUM(t.amount), 0) AS spent,
           COALESCE(b.monthly_cap, 0) AS monthly_cap,
           COALESCE(b.warn_threshold, 0.9) AS warn_threshold
    FROM categories c
    LEFT JOIN transactions t
      ON t.category_id = c.id
      AND t.user_id = $4
      AND t.type = 'expense'
      AND t.occurred_at >= ($1::timestamp AT TIME ZONE $3)
      AND t.occurred_at <  ($2::timestamp AT TIME ZONE $3)
    LEFT JOIN budgets b ON b.category_id = c.id AND b.user_id = $4
    WHERE c.user_id = $4 AND c.kind = 'expense' AND c.is_archived = FALSE
    GROUP BY c.id, c.key, c.label, c.icon, c.color, b.monthly_cap, b.warn_threshold
    ORDER BY c.sort_order
  `;
  const byCategory = await query(categorySql, [from, to, env.app.timezone, userId]);

  return {
    range: { from, to, timezone: env.app.timezone },
    inflow,
    outflow,
    net: inflow - outflow,
    byCategory: byCategory.rows.map((r) => ({
      categoryId: r.category_id,
      key: r.key,
      label: r.label,
      icon: r.icon,
      color: r.color,
      spent: Number(r.spent),
      monthlyCap: Number(r.monthly_cap),
      warnThreshold: Number(r.warn_threshold),
    })),
  };
}

module.exports = { getMonthlyStats, currentMonthRange };