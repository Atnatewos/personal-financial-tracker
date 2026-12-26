/**
 * @file apps/api/src/services/csv.service.js
 */

const { query } = require('../db/pool');

function csvEscape(value) {
  const s = value === null || value === undefined ? '' : String(value);
  if (/[",\n\r]/.test(s)) return `"${s.replace(/"/g, '""')}"`;
  return s;
}

async function exportTransactionsCsv(userId, filters = {}) {
  const where = ['t.user_id = $1'];
  const params = [userId];
  let idx = 2;
  if (filters.from) { where.push(`t.occurred_at >= $${idx++}`); params.push(filters.from); }
  if (filters.to) { where.push(`t.occurred_at < $${idx++}`); params.push(filters.to); }

  const sql = `
    SELECT t.id, t.occurred_at, t.type, t.amount,
           COALESCE(c.key, 'transfer') AS category,
           COALESCE(c.label, 'Transfer') AS category_label,
           w.name AS wallet,
           tw.name AS to_wallet,
           t.note
    FROM transactions t
    LEFT JOIN categories c ON c.id = t.category_id
    LEFT JOIN wallets w ON w.id = t.wallet_id
    LEFT JOIN wallets tw ON tw.id = t.to_wallet_id
    WHERE ${where.join(' AND ')}
    ORDER BY t.occurred_at DESC, t.id DESC
  `;
  const { rows } = await query(sql, params);

  const header = ['Date', 'Time', 'Type', 'Category', 'Wallet', 'To Wallet', 'Amount (ETB)', 'Note'];
  const lines = [header.map(csvEscape).join(',')];

  for (const r of rows) {
    const d = new Date(r.occurred_at);
    const datePart = d.toISOString().slice(0, 10);
    const timePart = d.toISOString().slice(11, 19);
    lines.push(
      [
        datePart,
        timePart,
        r.type,
        r.category_label,
        r.wallet || '',
        r.to_wallet || '',
        Number(r.amount).toFixed(2),
        r.note || '',
      ]
        .map(csvEscape)
        .join(',')
    );
  }

  const csv = lines.join('\n');
  const filename = `babi-financials-${new Date().toISOString().slice(0, 10)}.csv`;
  return { csv, filename };
}

module.exports = { exportTransactionsCsv };