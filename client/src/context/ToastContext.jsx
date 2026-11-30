// MapMyDay · client/src/context/ToastContext.jsx
// pushToast(message, tone) and the toast list on screen.
// Steps 2.9, 5.8 · Weeks 2, 5 · docs/FILE-STRUCTURE.md

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';

const ToastContext = createContext(null);

// How long a toast stays. An error stays longer: it is more important and often longer to read.
const SHOW_MS = { success: 4000, info: 4000, error: 8000 };

// A mark in front of each toast, so its kind shows without seeing the border colour (Step 5.8).
const MARKS = { success: '✓', error: '!', info: 'i' };

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]); // [{ id, message, tone }]
  // Refs, not state: changing them must not draw the screen again.
  const nextId = useRef(1);
  const timers = useRef(new Map()); // toast id -> its timer

  const removeToast = useCallback((id) => {
    clearTimeout(timers.current.get(id));
    timers.current.delete(id);
    setToasts((current) => current.filter((toast) => toast.id !== id));
  }, []);

  // tone: 'success', 'error' or 'info'. Any page can call this through useToast().
  const pushToast = useCallback(
    (message, tone = 'info') => {
      const id = nextId.current++;
      setToasts((current) => [...current, { id, message, tone }]);
      timers.current.set(
        id,
        setTimeout(() => removeToast(id), SHOW_MS[tone] ?? SHOW_MS.info),
      );
    },
    [removeToast],
  );

  // If the provider ever leaves the screen, stop every timer that is still waiting.
  useEffect(() => {
    const running = timers.current;
    return () => running.forEach((timer) => clearTimeout(timer));
  }, []);

  const value = useMemo(() => ({ pushToast }), [pushToast]);

  return (
    <ToastContext.Provider value={value}>
      {children}
      {/* Always in the page, even when empty: a screen reader only reads new text inside a live area
          that was already there. "polite" waits until it has finished its current sentence. */}
      <div className="toast-region" aria-live="polite">
        {toasts.map((toast) => (
          <div key={toast.id} className={`toast toast-${toast.tone}`}>
            {/* Step 5.8: the border colour alone told "done" from "problem". The mark shows it to the
                eye, the hidden word says it aloud ("Error: Could not save"). */}
            <span className="toast-mark" aria-hidden="true">{MARKS[toast.tone] ?? MARKS.info}</span>
            <span className="toast-message">
              {toast.tone === 'error' && <span className="visually-hidden">Error: </span>}
              {toast.message}
            </span>
            {/* A message that leaves by itself must also be closable by hand. */}
            <button type="button" className="toast-close" aria-label="Close message" onClick={() => removeToast(toast.id)}>
              ×
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export const useToast = () => {
  const value = useContext(ToastContext);
  if (!value) throw new Error('useToast must be used inside <ToastProvider>');
  return value;
};
