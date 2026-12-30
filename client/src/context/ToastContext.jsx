// MapMyDay · client/src/context/ToastContext.jsx
// pushToast(message, tone, action) and the toast list on screen.
// Steps 2.9, 5.8, UI-03, UI-15, UI-16 · Weeks 2, 5 · docs/FILE-STRUCTURE.md

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import Icon from '../components/common/Icon';
import useSlowServer from '../hooks/useSlowServer';
import { focusTitle } from '../utils/focus';

const ToastContext = createContext(null);

// How long a toast stays. An error stays longer: it is more important and often longer to read.
const SHOW_MS = { success: 4000, info: 4000, error: 8000 };
// With a button in it (Undo), long enough to read, decide and reach the button.
const ACTION_MS = 8000;

// A mark in front of each toast, so its kind shows without seeing the border colour (Step 5.8).
const MARKS = { success: '✓', error: '!', info: 'i' };

// "Waking up the server": for a wait with no spinner on the page, such as Log in or Save. A spinner says
// the same words itself, and then this one is hidden (base.css).
function SlowNote() {
  const slow = useSlowServer();
  return slow ? <p className="toast toast-info slow-note">{slow}</p> : null;
}

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]); // [{ id, message, tone, action }]
  // Refs, not state: changing them must not draw the screen again.
  const nextId = useRef(1);
  const timers = useRef(new Map()); // toast id -> its timer
  const cameFrom = useRef(null); // the control that had the focus before it went to a message

  const removeToast = useCallback((id) => {
    clearTimeout(timers.current.get(id));
    timers.current.delete(id);
    setToasts((current) => current.filter((toast) => toast.id !== id));
  }, []);

  // Start (or start again) the time a toast stays.
  const startTimer = useCallback(
    ({ id, tone, action }) => {
      clearTimeout(timers.current.get(id));
      timers.current.set(
        id,
        setTimeout(() => removeToast(id), action ? ACTION_MS : (SHOW_MS[tone] ?? SHOW_MS.info)),
      );
    },
    [removeToast],
  );

  // tone: 'success', 'error' or 'info'. Any page can call this through useToast().
  // action (optional): { label, onClick }, one button inside the toast, like Undo. It is a shortcut:
  // the toast leaves by itself, so the same thing must also be possible somewhere on the page.
  const pushToast = useCallback(
    (message, tone = 'info', action = null) => {
      const toast = { id: nextId.current++, message, tone, action };
      setToasts((current) => [...current, toast]);
      startTimer(toast);
    },
    [startTimer],
  );

  // A message goes away with the button that was pressed in it, and then a keyboard user was at the top of the
  // page again. Now the focus goes back to where it came from. After an Undo, the page may know a better
  // place (the item that is back), so it goes first. Two frames: React has drawn the change by then.
  // Only after a key: with a finger or a mouse nobody looks for the focus, and a box would open the keyboard.
  const pressButton = async (e, toast, action) => {
    const byKey = e.detail === 0;
    removeToast(toast.id);
    await action?.();
    if (!byKey) return;
    requestAnimationFrame(() =>
      requestAnimationFrame(() => {
        if (document.activeElement !== document.body) return;
        cameFrom.current?.focus();
        if (document.activeElement === document.body) focusTitle(); // it is not in the page any more
      }),
    );
  };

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
      <div
        className="toast-region"
        aria-live="polite"
        onFocus={(e) => {
          if (!e.currentTarget.contains(e.relatedTarget)) cameFrom.current = e.relatedTarget;
        }}
      >
        <SlowNote />
        {toasts.map((toast) => (
          // A toast waits while the pointer or the keyboard focus is on it, so nobody loses the race for Undo.
          <div
            key={toast.id}
            className={`toast toast-${toast.tone}`}
            onMouseEnter={() => clearTimeout(timers.current.get(toast.id))}
            onMouseLeave={() => startTimer(toast)}
            onFocus={() => clearTimeout(timers.current.get(toast.id))}
            onBlur={() => startTimer(toast)}
          >
            {/* Step 5.8: the border colour alone told "done" from "problem". The mark shows it to the
                eye, the hidden word says it aloud ("Error: Could not save"). */}
            <span className="toast-mark" aria-hidden="true">{MARKS[toast.tone] ?? MARKS.info}</span>
            <span className="toast-message">
              {toast.tone === 'error' && <span className="visually-hidden">Error: </span>}
              {toast.message}
            </span>
            {toast.action && (
              <button
                type="button"
                className="toast-action"
                onClick={(e) => pressButton(e, toast, toast.action.onClick)}
              >
                {toast.action.label}
              </button>
            )}
            {/* A message that leaves by itself must also be closable by hand. */}
            <button type="button" className="toast-close" aria-label="Close message" onClick={(e) => pressButton(e, toast)}>
              <Icon name="close" size={16} />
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
