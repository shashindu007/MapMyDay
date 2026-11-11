// MapMyDay · client/src/context/ToastContext.jsx
// pushToast(message, tone) and the toast list on screen.
// Step 2.9 · Week 2 · docs/FILE-STRUCTURE.md

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';

const ToastContext = createContext(null);

// How long a toast stays. An error stays longer: it is more important and often longer to read.
const SHOW_MS = { success: 4000, info: 4000, error: 8000 };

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
            <span>{toast.message}</span>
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
