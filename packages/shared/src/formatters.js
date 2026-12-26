/**
 * @file packages/shared/src/formatters.js
 *
 * Formatting helpers shared by API + web.
 * - `formatAmount`    → "1,234.50"
 * - `formatCurrency`  → "ETB 1,234.50"
 * - `formatSigned`    → "+1,234.50" | "-1,234.50" | "0.00"
 * - `formatDate`      → "Dec 26, 2026"
 * - `formatTime`      → "12:18"
 * - `groupByDay`      → day-grouped list for timelines
 */

const { appConfig } = require('./config/app');

const DEFAULT_LOCALE = appConfig.locale;

function formatAmount(value, options = {}) {
  const decimals = options.decimals ?? appConfig.currencyDecimals;
  const num = Number(value);
  if (!Number.isFinite(num)) return '0';
  return num.toLocaleString(DEFAULT_LOCALE, {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
}

function formatCurrency(value, options = {}) {
  return `${appConfig.currency} ${formatAmount(value, options)}`;
}

/**
 * Signed display for lists — leading + or -, zero has no sign.
 * @param {number} value
 * @param {{ decimals?: number }} [options]
 */
function formatSigned(value, options = {}) {
  const num = Number(value) || 0;
  if (num === 0) return formatAmount(0, options);
  const sign = num > 0 ? '+' : '-';
  return `${sign}${formatAmount(Math.abs(num), options)}`;
}

function formatDate(iso) {
  const d = iso instanceof Date ? iso : new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleDateString(DEFAULT_LOCALE, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

function formatTime(iso) {
  const d = iso instanceof Date ? iso : new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleTimeString(DEFAULT_LOCALE, { hour: '2-digit', minute: '2-digit' });
}

/**
 * Group a list of items by a date key (YYYY-MM-DD in local time).
 * Returns groups sorted newest-first, each with a human label ("Today",
 * "Yesterday", or "Dec 25, 2026").
 * @template T
 * @param {T[]} items
 * @param {(item: T) => string|Date} getDate
 * @param {{ todayLabel: string, yesterdayLabel: string }} labels
 * @returns {{ dateKey: string, label: string, items: T[] }[]}
 */
function groupByDay(items, getDate, labels) {
  const groups = new Map();
  for (const item of items) {
    const d = getDate(item);
    const date = d instanceof Date ? d : new Date(d);
    const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(item);
  }

  const today = new Date();
  const todayKey = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
  const y = new Date(today);
  y.setDate(y.getDate() - 1);
  const yesterdayKey = `${y.getFullYear()}-${String(y.getMonth() + 1).padStart(2, '0')}-${String(y.getDate()).padStart(2, '0')}`;

  return Array.from(groups.entries())
    .sort(([a], [b]) => (a < b ? 1 : -1))
    .map(([dateKey, list]) => {
      let label;
      if (dateKey === todayKey) label = labels.todayLabel;
      else if (dateKey === yesterdayKey) label = labels.yesterdayLabel;
      else label = formatDate(dateKey);
      return { dateKey, label, items: list };
    });
}

module.exports = {
  formatAmount,
  formatCurrency,
  formatSigned,
  formatDate,
  formatTime,
  groupByDay,
};