// MapMyDay · client/src/utils/focusTimer.js
// The focus timer's rules: start, pause, resume, finish, and the time left. Pure functions.
// Step 4.1 · Week 4 · docs/FILE-STRUCTURE.md

// THE BIG IDEA: we never count seconds. A counter that adds 1 every second is wrong after a
// refresh (it starts again at 0), in a background tab (browsers slow timers down there), and
// after the laptop sleeps (nothing runs at all). Instead we save WHEN the timer started and
// how long it was paused. The time left is then always a sum with the real clock:
//
//   elapsed   = (now - startedAt) - pausedMs
//   remaining = durationMs - elapsed
//
// Every function here takes `now` as an argument instead of reading the clock itself.
// Same input, same answer: easy to check by hand and to test later with Vitest.

export const MIN_MINUTES = 1;
export const MAX_MINUTES = 480; // 8 hours: a full working day in one sitting is more than enough
export const PRESET_MINUTES = [15, 25, 45, 60];

const MINUTE_MS = 60 * 1000;
const STATUSES = new Set(['idle', 'running', 'paused', 'done']);

export const IDLE = Object.freeze({ status: 'idle' });

// A saved timer comes from localStorage, which anyone can edit in DevTools.
// Check its shape before trusting it; anything odd becomes IDLE instead of a crash.
export const isValidTimer = (timer) => {
  if (!timer || !STATUSES.has(timer.status)) return false;
  if (timer.status === 'idle') return true;
  const isTime = (n) => Number.isFinite(n) && n >= 0;
  return (
    typeof timer.title === 'string' &&
    ['bound', 'adhoc'].includes(timer.mode) &&
    isTime(timer.startedAt) &&
    isTime(timer.pausedMs) &&
    Number.isFinite(timer.durationMs) &&
    timer.durationMs >= MIN_MINUTES * MINUTE_MS &&
    (timer.status !== 'paused' || isTime(timer.pausedAt)) &&
    (timer.status !== 'done' || isTime(timer.endedAt))
  );
};

const clampMinutes = (minutes) => Math.min(MAX_MINUTES, Math.max(MIN_MINUTES, Math.round(Number(minutes) || MIN_MINUTES)));

// settings: { mode: 'bound' | 'adhoc', title, minutes, category, goal, slotId, date }
// 'bound' is a session for one schedule slot (slotId). 'adhoc' is free work with its own title.
export const startTimer = (settings, now) => ({
  status: 'running',
  mode: settings.mode === 'bound' && settings.slotId ? 'bound' : 'adhoc',
  title: String(settings.title ?? '').trim(),
  category: String(settings.category ?? '').trim(),
  goal: String(settings.goal ?? '').trim(),
  slotId: settings.mode === 'bound' ? (settings.slotId ?? null) : null,
  date: settings.date ?? null, // the user's 'YYYY-MM-DD' when it started; Step 4.2 saves it
  durationMs: clampMinutes(settings.minutes) * MINUTE_MS,
  startedAt: now,
  pausedAt: null, // set while paused
  pausedMs: 0, // all the paused time so far
  endedAt: null,
  endReason: null, // 'time_up' or 'stopped'
});

// How much focus time has passed. A paused or finished timer is frozen at that moment.
export const elapsedMs = (timer, now) => {
  if (timer.status === 'idle') return 0;
  const until = timer.endedAt ?? timer.pausedAt ?? now;
  // Math.max: if someone moves the computer's clock backwards, show 0, never a negative time.
  return Math.min(timer.durationMs, Math.max(0, until - timer.startedAt - timer.pausedMs));
};

export const remainingMs = (timer, now) => (timer.status === 'idle' ? 0 : timer.durationMs - elapsedMs(timer, now));

// Each change returns a NEW object (never edits the old one), so React sees the change.
// A change that makes no sense in the current state returns the same timer: nothing happens.

export const pauseTimer = (timer, now) => (timer.status === 'running' ? { ...timer, status: 'paused', pausedAt: now } : timer);

export const resumeTimer = (timer, now) =>
  timer.status === 'paused'
    ? { ...timer, status: 'running', pausedMs: timer.pausedMs + Math.max(0, now - timer.pausedAt), pausedAt: null }
    : timer;

// Finish now: by hand ("Finish"), or because the time ran out.
export const finishTimer = (timer, now) => {
  if (timer.status !== 'running' && timer.status !== 'paused') return timer;
  // The moment the time really ran out. If the laptop slept through it, that moment is in the
  // past, and we use it: the session lasted its full length, not "until I opened the lid".
  const naturalEnd = timer.startedAt + timer.pausedMs + timer.durationMs;
  const endedAt = timer.status === 'paused' ? timer.pausedAt : Math.min(now, naturalEnd);
  const finished = { ...timer, status: 'done', pausedAt: null, endedAt };
  return { ...finished, endReason: remainingMs(finished, now) <= 0 ? 'time_up' : 'stopped' };
};

// Called on every tick and when a tab comes back: a running timer whose time is over becomes 'done'.
export const settleTimer = (timer, now) =>
  timer.status === 'running' && remainingMs(timer, now) <= 0 ? finishTimer(timer, now) : timer;

// Whole minutes, for "You focused 23 of 25 minutes". toMinutes(elapsedMs(timer, now)).
export const toMinutes = (ms) => Math.round(ms / MINUTE_MS);

// 1500000 -> '25:00', 3723000 -> '1:02:03'. Seconds round UP, so a fresh 25-minute timer
// shows 25:00 (not 24:59) and 0:00 appears only when the time is really over.
export const formatClock = (ms) => {
  const total = Math.max(0, Math.ceil(ms / 1000));
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = String(total % 60).padStart(2, '0');
  return h > 0 ? `${h}:${String(m).padStart(2, '0')}:${s}` : `${m}:${s}`;
};
