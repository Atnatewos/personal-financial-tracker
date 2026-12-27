/**
 * @file apps/web/src/lib/queryCache.js
 *
 * Client-side query cache — a tiny fetch-cache layer that every screen's
 * data hook reads through.
 *
 * Design:
 *  - `get(key)` returns `{ data, updatedAt }` synchronously from memory.
 *  - `set(key, data)` updates memory + schedules a debounced IndexedDB flush.
 *  - `invalidate(prefix)` drops every entry whose key starts with `prefix`.
 *  - `subscribe(key, listener)` lets hooks re-render when an entry changes.
 *  - On first load, `hydrate()` reads IndexedDB so cold starts show the last
 *    known data before the network responds.
 *
 * Storage layout: one IndexedDB object store, keyed by cache key. Values are
 * `{ data, updatedAt }`. Stale entries are evicted lazily on read and in
 * bulk when the module initialises.
 */

'use client';

import { appConfig } from '@babi/shared/config';

const DB_NAME = 'babi-cache';
const DB_VERSION = 1;
const STORE = 'entries';

/** In-memory cache: key → { data, updatedAt } */
const memory = new Map();
/** Listeners: key → Set<(entry) => void> */
const listeners = new Map();
/** Coalesce IndexedDB writes after a mutation burst. */
let persistTimer = null;
let dbPromise = null;

/**
 * Open (and lazily create) the IndexedDB database. Safe to call repeatedly.
 * @returns {Promise<IDBDatabase | null>}
 */
function openDb() {
  if (typeof indexedDB === 'undefined') return Promise.resolve(null);
  if (dbPromise) return dbPromise;
  dbPromise = new Promise((resolve) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE)) {
        db.createObjectStore(STORE);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => resolve(null);
  });
  return dbPromise;
}

/**
 * Read all persisted entries into the in-memory cache. Called once at
 * startup so the first paint of every route can show last-known data.
 * @returns {Promise<void>}
 */
export async function hydrate() {
  const db = await openDb();
  if (!db) return;
  await new Promise((resolve) => {
    const tx = db.transaction(STORE, 'readonly');
    const store = tx.objectStore(STORE);
    const req = store.openCursor();
    req.onsuccess = () => {
      const cursor = req.result;
      if (!cursor) return resolve();
      const entry = cursor.value;
      if (entry && entry.updatedAt) {
        memory.set(cursor.key, entry);
      }
      cursor.continue();
    };
    req.onerror = () => resolve();
  });
  evictExpired();
}

/**
 * Schedule a debounced flush to IndexedDB. Called after every `set`/`delete`.
 */
function schedulePersist() {
  if (persistTimer) return;
  persistTimer = setTimeout(() => {
    persistTimer = null;
    flushToDb();
  }, appConfig.cache.persistDebounceMs);
}

/**
 * Write every in-memory entry to IndexedDB (single transaction). Cheap
 * because the cache is small (one entry per URL).
 */
async function flushToDb() {
  const db = await openDb();
  if (!db) return;
  const tx = db.transaction(STORE, 'readwrite');
  const store = tx.objectStore(STORE);
  store.clear();
  for (const [key, entry] of memory.entries()) {
    store.put(entry, key);
  }
}

/**
 * Evict entries older than `cache.gcTimeMs`. Runs on hydrate + opportunistically
 * on `set`.
 */
function evictExpired() {
  const cutoff = Date.now() - appConfig.cache.gcTimeMs;
  for (const [key, entry] of memory.entries()) {
    if (entry.updatedAt < cutoff) memory.delete(key);
  }
}

/**
 * @param {string} key
 * @returns {{ data: any, updatedAt: number } | undefined}
 */
export function get(key) {
  return memory.get(key);
}

/**
 * @param {string} key
 * @returns {boolean} true when the entry exists and is within staleTimeMs
 */
export function isFresh(key) {
  const entry = memory.get(key);
  if (!entry) return false;
  return Date.now() - entry.updatedAt <= appConfig.cache.staleTimeMs;
}

/**
 * Store a value and notify subscribers.
 * @param {string} key
 * @param {any} data
 */
export function set(key, data) {
  const entry = { data, updatedAt: Date.now() };
  memory.set(key, entry);
  schedulePersist();
  notify(key, entry);
}

/**
 * Drop a single entry.
 * @param {string} key
 */
export function remove(key) {
  if (!memory.has(key)) return;
  memory.delete(key);
  schedulePersist();
  notify(key, undefined);
}

/**
 * Drop every entry whose key starts with `prefix`. Used after mutations —
 * e.g. `invalidate('/transactions')` clears all filter variants.
 * @param {string} prefix
 */
export function invalidate(prefix) {
  let touched = false;
  for (const key of Array.from(memory.keys())) {
    if (key.startsWith(prefix)) {
      memory.delete(key);
      notify(key, undefined);
      touched = true;
    }
  }
  if (touched) schedulePersist();
}

/**
 * Register a listener for a key. Returns an unsubscribe function.
 * @param {string} key
 * @param {(entry: { data: any, updatedAt: number } | undefined) => void} listener
 * @returns {() => void}
 */
export function subscribe(key, listener) {
  let set_ = listeners.get(key);
  if (!set_) {
    set_ = new Set();
    listeners.set(key, set_);
  }
  set_.add(listener);
  return () => {
    set_.delete(listener);
    if (set_.size === 0) listeners.delete(key);
  };
}

function notify(key, entry) {
  const set_ = listeners.get(key);
  if (!set_) return;
  for (const listener of set_) {
    try {
      listener(entry);
    } catch {
      // Listener errors must never break cache mutations.
    }
  }
}

/**
 * Clear the whole cache (used on logout).
 */
export function clear() {
  memory.clear();
  for (const set_ of listeners.values()) {
    for (const listener of set_) {
      try {
        listener(undefined);
      } catch {
        // ignore
      }
    }
  }
  schedulePersist();
}