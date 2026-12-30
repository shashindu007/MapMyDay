// MapMyDay · client/src/context/FocusContext.jsx
// Mounts useFocusEngine once, above the routes. Saves each finished session (offline queue).
// Steps 4.1, 4.2, UI-11 · Week 4 · docs/FILE-STRUCTURE.md

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { saveFocusSession } from '../api/analytics';
import useFocusEngine from '../hooks/useFocusEngine';
import { notifyIfHidden } from '../hooks/useNotificationEngine';
import { sessionFromTimer } from '../utils/focusTimer';
import { dropFromQueue, enqueue, readQueue, userKey } from '../utils/storage';
import { useAuth } from './AuthContext';
import { useRoutines } from './RoutineContext';
import { useSchedule } from './ScheduleContext';
import { useTasks } from './TaskContext';
import { useToast } from './ToastContext';

const FocusContext = createContext(null);

// Errors worth trying again later: no answer at all (offline, server asleep), logged out,
// too many requests, or a server problem. Anything else (400, 404) will fail the same way again.
const isTemporary = (err) => err.status === 0 || err.status === 401 || err.status === 429 || err.status >= 500;

// The focus screen shows the end of a session itself, so there a message would say it twice.
const onFocusScreen = () => window.location.pathname === '/focus';

// Why a provider above the routes? A component lives only while its page is open. If the timer
// lived inside the Today page, opening the Week page would end it. Up here it lives as long as
// the user is logged in, and every page (the top bar too) reads the same one timer.
export function FocusProvider({ children }) {
  const { user } = useAuth();
  const { pushToast } = useToast();
  const { applySlot } = useSchedule();
  const { applyTask } = useTasks();
  const { fetchDaily } = useRoutines();

  // ---------- Step 4.2: saving finished sessions ----------
  // A finished session goes into a queue in localStorage FIRST, then we try to send it.
  // It leaves the queue only after the server said yes. So nothing is lost when offline.
  const queueKey = userKey(user.id, 'focus-queue');
  const [queue, setQueue] = useState(() => readQueue(queueKey));
  const [offline, setOffline] = useState(false); // the last try could not reach the server
  const [rejected, setRejected] = useState({}); // client_id -> why the server refused it
  const sending = useRef(false);

  // The server's answer changed a slot or made a task: show it on Today without a reload.
  const applyResult = useCallback(
    ({ slot, task }) => {
      if (slot) {
        applySlot(slot);
        // A routine slot also completed its routine item on the server; load that day's routines again.
        if (slot.routine_instance) fetchDaily(slot.scheduled_date).catch(() => {});
      }
      if (task) applyTask(task);
    },
    [applySlot, applyTask, fetchDaily],
  );

  // Send everything that is waiting, oldest first. One run at a time.
  const flush = useCallback(async () => {
    if (sending.current) return;
    sending.current = true;
    const tried = new Set();
    try {
      // Read the queue again each round: a session that finished DURING this run is picked up too.
      for (;;) {
        const session = readQueue(queueKey).find((s) => !tried.has(s.client_id));
        if (!session) break;
        tried.add(session.client_id);
        try {
          const result = await saveFocusSession(session);
          dropFromQueue(queueKey, session.client_id);
          applyResult(result);
          setOffline(false);
          if (!result.duplicate && !onFocusScreen()) {
            const where = result.slot ? 'The slot is marked as done.' : 'Added to today as a done task.';
            pushToast(`Focus saved: ${session.actual_minutes} min on ${session.title}. ${where}`, 'success');
          }
        } catch (err) {
          if (isTemporary(err)) {
            setOffline(true);
            break; // keep it, and everything after it, for the next try
          }
          // The server will never accept this one. Drop it, and say so instead of trying forever.
          dropFromQueue(queueKey, session.client_id);
          setRejected((current) => ({ ...current, [session.client_id]: err.message }));
          pushToast(`Could not save the focus session: ${err.message}`, 'error');
        }
      }
    } finally {
      sending.current = false;
      // Nothing was sent: the queue did not change, so do not draw the screen again for nothing.
      if (tried.size > 0) setQueue(readQueue(queueKey));
    }
  }, [queueKey, applyResult, pushToast]);

  // Called by the engine once, when a session ends in this tab.
  const onFinished = useCallback(
    (timer) => {
      if (timer.endReason === 'time_up') {
        const words = timer.mode === 'break' ? 'Your break is over.' : `Time is up: ${timer.title}. Well done!`;
        if (!onFocusScreen()) pushToast(words, 'success');
        // The user may be working in another window, and would not know that the time is up.
        notifyIfHidden(words, `focus-${timer.id}`, user.notification_preferences?.browser_push);
      }
      const session = sessionFromTimer(timer, user.timezone);
      if (!session) return; // a break, or shorter than a minute: nothing to save
      setQueue(enqueue(queueKey, session));
      flush();
    },
    [user.timezone, user.notification_preferences, queueKey, flush, pushToast],
  );

  const engine = useFocusEngine(user.id, { onFinished });

  // Try again: when the app opens (something may be left from last time), when the browser
  // says the connection is back, and when the tab becomes visible.
  useEffect(() => {
    flush();
    const onVisible = () => {
      if (document.visibilityState === 'visible') flush();
    };
    window.addEventListener('online', flush);
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      window.removeEventListener('online', flush);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, [flush]);

  // Another tab changed the queue (it saved a session): show the same thing here.
  useEffect(() => {
    const onStorage = (e) => {
      if (e.key === null || e.key === queueKey) setQueue(readQueue(queueKey));
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, [queueKey]);

  // How the finished timer on screen is doing: 'short', 'waiting', 'offline', 'rejected' or 'saved'.
  // null for a break: it is never saved.
  const { timer } = engine;
  const saveStatus = useMemo(() => {
    if (timer.status !== 'done' || timer.mode === 'break') return null;
    const session = sessionFromTimer(timer, user.timezone);
    if (!session) return { state: 'short' };
    if (rejected[session.client_id]) return { state: 'rejected', message: rejected[session.client_id] };
    if (queue.some((s) => s.client_id === session.client_id)) return { state: offline ? 'offline' : 'waiting' };
    return { state: 'saved' };
  }, [timer, user.timezone, queue, offline, rejected]);

  const value = useMemo(() => ({ ...engine, saveStatus, retrySave: flush }), [engine, saveStatus, flush]);

  return <FocusContext.Provider value={value}>{children}</FocusContext.Provider>;
}

// Only the small pieces that show the timer should call this: the value changes every second
// while it runs, and every component that reads it draws again each time.
export const useFocus = () => {
  const value = useContext(FocusContext);
  if (!value) throw new Error('useFocus must be used inside <FocusProvider>');
  return value;
};
