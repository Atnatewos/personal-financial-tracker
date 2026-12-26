/**
 * Client-side utility helpers.
 */

/**
 * Join class names, dropping falsy values.
 * @param {...(string|false|null|undefined)} parts
 * @returns {string}
 */
export function cn(...parts) {
  return parts.filter(Boolean).join(' ');
}

/**
 * Format a Date (or ISO string) as a local short date.
 * @param {string|Date} value
 * @returns {string}
 */
export function formatDateShort(value) {
  const d = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

/**
 * Format an ISO timestamp as a short time string.
 * @param {string|Date} value
 * @returns {string}
 */
export function formatTimeShort(value) {
  const d = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
}

/**
 * Group a list of items by a date key (YYYY-MM-DD in local time).
 * Used by the History screen's day-grouped timeline.
 * @template T
 * @param {T[]} items
 * @param {(item: T) => string|Date} getDate
 * @returns {{ dateKey: string, label: string, items: T[] }[]}
 */
export function groupByDay(items, getDate) {
  const groups = new Map();
  for (const item of items) {
    const d = getDate(item);
    const date = d instanceof Date ? d : new Date(d);
    const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(item);
  }
  return Array.from(groups.entries())
    .sort(([a], [b]) => (a < b ? 1 : -1)) // newest first
    .map(([dateKey, list]) => ({ dateKey, label: dateKey, items: list }));
}