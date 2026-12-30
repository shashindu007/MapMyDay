// MapMyDay · client/src/hooks/useFocusEngine.js
// Focus timer state: idle, running, paused, done. Saved to localStorage.
// Steps 4.1, 4.2, UI-11 · Week 4 · docs/FILE-STRUCTURE.md

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  IDLE,
  elapsedMs,
  finishTimer,
  isValidTimer,
  pauseTimer,
  remainingMs,
  resumeTimer,
  settleTimer,
  startTimer,
} from '../utils/focusTimer';
import { readJson, removeKey, userKey, writeJson } from '../utils/storage';

const TICK_MS = 1000;

// A random id for each session, so the server can spot the same session sent twice (Step 4.2).
// randomUUID only exists on https and localhost; the fallback is still unique enough for one user.
const newSessionId = () =>
  globalThis.crypto?.randomUUID?.() ?? `s${Date.now()}${Math.random().toString(36).slice(2, 10)}`;

const loadTimer = (key) => {
  const saved = readJson(key);
  return isValidTimer(saved) ? saved : IDLE;
};

// The React side of the timer. The rules live in utils/focusTimer.js; this hook only
//   1. keeps the timer in state AND in localStorage (so a refresh finds it again),
//   2. redraws once a second while it runs,
//   3. checks again the moment a tab becomes visible (after sleep or a background tab),
//   4. follows changes made in another tab of the same browser.
// Mount it ONCE (FocusProvider does that), or two copies would fight over the same timer.
//
// onFinished(timer) is called ONCE per session, in the tab where it finished: when the time ran
// out, or when the user pressed "Finish now". Other tabs only hear about it (storage event).
export default function useFocusEngine(userId, { onFinished } = {}) {
  const key = userKey(userId, 'focus');
  const [timer, setTimer] = useState(() => loadTimer(key));
  const [now, setNow] = useState(() => Date.now());

  // A ref always holds the latest timer, so the actions below never read an old copy
  // from an earlier render, and they can stay the same functions between renders.
  const timerRef = useRef(timer);
  const onFinishedRef = useRef(onFinished);
  useEffect(() => {
    onFinishedRef.current = onFinished;
  }, [onFinished]);

  // The one way to change the timer: memory, screen and localStorage all at once.
  // An idle timer is removed instead of saved: nothing to remember.
  const commit = useCallback(
    (next) => {
      const before = timerRef.current;
      timerRef.current = next;
      setTimer(next);
      if (next.status === 'idle') removeKey(key);
      else writeJson(key, next);
      // Running or paused -> done: the session just ended here. Tell the provider, once.
      if (next.status === 'done' && before.status !== 'done') onFinishedRef.current?.(next);
    },
    [key],
  );

  // Look at the clock. If the time ran out (maybe while the laptop slept), finish the timer.
  const tick = useCallback(() => {
    const at = Date.now();
    setNow(at);
    const current = timerRef.current;
    const settled = settleTimer(current, at);
    if (settled !== current) commit(settled);
  }, [commit]);

  // Every button goes through here: settle first (so "Pause" on a timer that already ran out
  // does not pause it), then apply the change. A change that does nothing saves nothing.
  const act = useCallback(
    (change) => {
      tick();
      const at = Date.now();
      const current = timerRef.current;
      const next = change(current, at);
      if (next !== current) commit(next);
      setNow(at);
    },
    [commit, tick],
  );

  const status = timer.status;

  // While it runs: redraw every second. Paused, idle or done: no timer at all, nothing to redraw.
  // The interval only REDRAWS. The time itself always comes from Date.now(), so a slow or
  // skipped tick can never make it wrong.
  useEffect(() => {
    if (status !== 'running') return undefined;
    const interval = setInterval(tick, TICK_MS);
    // Clean up, or every start and pause would leave one more interval running.
    return () => clearInterval(interval);
  }, [status, tick]);

  // A background tab and a sleeping laptop slow or stop setInterval. The moment the page is
  // visible again, look at the clock once, instead of waiting for the next slow tick.
  useEffect(() => {
    const onVisible = () => {
      if (document.visibilityState === 'visible') tick();
    };
    document.addEventListener('visibilitychange', onVisible);
    return () => document.removeEventListener('visibilitychange', onVisible);
  }, [tick]);

  // Two tabs: the browser fires "storage" in the OTHER tabs when one tab changes a key.
  // So a pause in one tab shows as paused in the other. (e.key is null after localStorage.clear().)
  useEffect(() => {
    const onStorage = (e) => {
      if (e.key !== null && e.key !== key) return;
      const next = loadTimer(key);
      timerRef.current = next;
      setTimer(next);
      setNow(Date.now());
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, [key]);

  // The actions. Each one is a pure rule from utils/focusTimer.js, run through act().
  // A finished session does not block the next one: it went into the save queue the moment it ended.
  const start = useCallback(
    (settings) =>
      act((current, at) =>
        current.status === 'idle' || current.status === 'done' ? startTimer({ ...settings, id: newSessionId() }, at) : current,
      ),
    [act],
  );
  const pause = useCallback(() => act(pauseTimer), [act]);
  const resume = useCallback(() => act(resumeTimer), [act]);
  const finish = useCallback(() => act(finishTimer), [act]);
  // Back to idle: after a finished session, or to throw a running one away.
  const reset = useCallback(() => act(() => IDLE), [act]);

  return useMemo(
    () => ({
      timer,
      status,
      elapsedMs: elapsedMs(timer, now),
      remainingMs: remainingMs(timer, now),
      start,
      pause,
      resume,
      finish,
      reset,
    }),
    [timer, status, now, start, pause, resume, finish, reset],
  );
}
