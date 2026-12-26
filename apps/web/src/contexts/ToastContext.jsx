/**
 * Toast context — transient notifications.
 *
 * `showToast(message, variant)` enqueues a message that appears for ~2.5s.
 * Only one toast is visible at a time (FIFO — new toasts replace the current).
 */

'use client';

import { createContext, useState, useCallback, useEffect, useRef } from 'react';

export const ToastContext = createContext({
  showToast: () => {},
});

export function ToastProvider({ children }) {
  const [message, setMessage] = useState('');
  const timerRef = useRef(null);

  const showToast = useCallback((msg) => {
    if (!msg) return;
    setMessage(msg);
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => setMessage(''), 2500);
  }, []);

  useEffect(
    () => () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    },
    []
  );

  return (
    <ToastContext.Provider value={{ showToast }}>
      {children}
      {message ? <ToastPortal message={message} /> : null}
    </ToastContext.Provider>
  );
}

/**
 * Inline toast portal — rendered outside the normal flow at the top of the
 * viewport. Kept here (not in components/ui/Toast.jsx) so the provider is
 * self-contained.
 */
function ToastPortal({ message }) {
  return (
    <div className="fixed top-6 left-1/2 -translate-x-1/2 z-[100] pointer-events-none">
      <div
        className="px-4 py-2.5 rounded-full shadow-xl text-xs font-semibold flex items-center gap-2"
        style={{
          backgroundColor: 'var(--color-surface)',
          border: '1px solid var(--color-accent)',
          color: 'var(--color-text-strong)',
        }}
      >
        <span className="w-2 h-2 rounded-full" style={{ backgroundColor: 'var(--color-accent)' }} />
        {message}
      </div>
    </div>
  );
}